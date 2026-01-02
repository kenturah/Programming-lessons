from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# Nigerian Tax Brackets (New Law)
TAX_BRACKETS = [
    {"limit": 800000, "rate": 0.0, "cumulative": 0},
    {"limit": 3000000, "rate": 0.15, "cumulative": 800000},  # Next 2.2M
    {"limit": 12000000, "rate": 0.18, "cumulative": 3000000},  # Next 9M
    {"limit": 25000000, "rate": 0.21, "cumulative": 12000000},  # Next 13M
    {"limit": 50000000, "rate": 0.23, "cumulative": 25000000},  # Next 25M
    {"limit": float('inf'), "rate": 0.25, "cumulative": 50000000},  # Above 50M
]


# Define Models
class IncomeSource(BaseModel):
    name: str
    amount: float


class TaxBreakdown(BaseModel):
    bracket: str
    taxable_amount: float
    rate: float
    tax: float


class TaxCalculationRequest(BaseModel):
    income_sources: List[IncomeSource]


class TaxCalculationResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    total_income: float
    total_tax: float
    net_income: float
    breakdown: List[TaxBreakdown]
    income_sources: List[IncomeSource]
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


def calculate_progressive_tax(total_income: float) -> tuple[float, List[TaxBreakdown]]:
    """Calculate progressive tax based on Nigerian tax brackets."""
    total_tax = 0.0
    breakdown = []
    
    for i, bracket in enumerate(TAX_BRACKETS):
        if total_income <= bracket["cumulative"]:
            break
            
        # Calculate taxable amount in this bracket
        if i == len(TAX_BRACKETS) - 1:  # Last bracket (above 50M)
            taxable_in_bracket = total_income - bracket["cumulative"]
        else:
            taxable_in_bracket = min(
                total_income - bracket["cumulative"],
                bracket["limit"] - bracket["cumulative"]
            )
        
        # Calculate tax for this bracket
        tax_in_bracket = taxable_in_bracket * bracket["rate"]
        total_tax += tax_in_bracket
        
        # Create bracket description
        if i == 0:
            bracket_desc = f"First ₦{bracket['limit']:,.0f}"
        elif i == len(TAX_BRACKETS) - 1:
            bracket_desc = f"Above ₦{bracket['cumulative']:,.0f}"
        else:
            bracket_desc = f"Next ₦{bracket['limit'] - bracket['cumulative']:,.0f}"
        
        # Add to breakdown
        breakdown.append(TaxBreakdown(
            bracket=bracket_desc,
            taxable_amount=taxable_in_bracket,
            rate=bracket["rate"],
            tax=tax_in_bracket
        ))
    
    return total_tax, breakdown


@api_router.get("/")
async def root():
    return {"message": "Nigerian Tax Calculator API"}


@api_router.post("/calculate-tax", response_model=TaxCalculationResponse)
async def calculate_tax(request: TaxCalculationRequest):
    """Calculate tax for multiple income sources."""
    # Calculate total income
    total_income = sum(source.amount for source in request.income_sources)
    
    # Calculate progressive tax
    total_tax, breakdown = calculate_progressive_tax(total_income)
    
    # Calculate net income
    net_income = total_income - total_tax
    
    # Create response
    calculation = TaxCalculationResponse(
        total_income=total_income,
        total_tax=total_tax,
        net_income=net_income,
        breakdown=breakdown,
        income_sources=request.income_sources
    )
    
    # Save to database
    doc = calculation.model_dump()
    doc['timestamp'] = doc['timestamp'].isoformat()
    await db.tax_calculations.insert_one(doc)
    
    return calculation


@api_router.get("/calculations", response_model=List[TaxCalculationResponse])
async def get_calculations():
    """Get all tax calculation history."""
    calculations = await db.tax_calculations.find({}, {"_id": 0}).sort("timestamp", -1).to_list(100)
    
    # Convert ISO string timestamps back to datetime objects
    for calc in calculations:
        if isinstance(calc['timestamp'], str):
            calc['timestamp'] = datetime.fromisoformat(calc['timestamp'])
    
    return calculations


@api_router.get("/calculations/{calculation_id}", response_model=TaxCalculationResponse)
async def get_calculation(calculation_id: str):
    """Get a specific tax calculation by ID."""
    calculation = await db.tax_calculations.find_one({"id": calculation_id}, {"_id": 0})
    
    if not calculation:
        raise HTTPException(status_code=404, detail="Calculation not found")
    
    # Convert ISO string timestamp back to datetime object
    if isinstance(calculation['timestamp'], str):
        calculation['timestamp'] = datetime.fromisoformat(calculation['timestamp'])
    
    return calculation


@api_router.delete("/calculations/{calculation_id}")
async def delete_calculation(calculation_id: str):
    """Delete a specific tax calculation."""
    result = await db.tax_calculations.delete_one({"id": calculation_id})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Calculation not found")
    
    return {"message": "Calculation deleted successfully"}


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()