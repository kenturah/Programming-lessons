import requests
import sys
import json
from datetime import datetime

class NigerianTaxCalculatorTester:
    def __init__(self, base_url="https://multi-income-tax.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })

    def test_api_root(self):
        """Test API root endpoint"""
        try:
            response = requests.get(f"{self.base_url}/")
            success = response.status_code == 200 and "Nigerian Tax Calculator API" in response.text
            self.log_test("API Root Endpoint", success, f"Status: {response.status_code}")
            return success
        except Exception as e:
            self.log_test("API Root Endpoint", False, str(e))
            return False

    def test_tax_calculation_basic(self):
        """Test basic tax calculation"""
        try:
            payload = {
                "income_sources": [
                    {"name": "Sales Revenue", "amount": 1000000}
                ]
            }
            response = requests.post(f"{self.base_url}/calculate-tax", json=payload)
            
            if response.status_code != 200:
                self.log_test("Basic Tax Calculation", False, f"Status: {response.status_code}")
                return False
            
            data = response.json()
            
            # Verify response structure
            required_fields = ["id", "total_income", "total_tax", "net_income", "breakdown", "income_sources", "timestamp"]
            missing_fields = [field for field in required_fields if field not in data]
            
            if missing_fields:
                self.log_test("Basic Tax Calculation", False, f"Missing fields: {missing_fields}")
                return False
            
            # Verify tax calculation for 1M income (should be 30,000 tax)
            expected_tax = 30000  # (1,000,000 - 800,000) * 0.15 = 30,000
            actual_tax = data["total_tax"]
            
            if abs(actual_tax - expected_tax) > 0.01:
                self.log_test("Basic Tax Calculation", False, f"Expected tax: {expected_tax}, got: {actual_tax}")
                return False
            
            self.log_test("Basic Tax Calculation", True, f"Tax calculated correctly: ₦{actual_tax:,.2f}")
            return True
            
        except Exception as e:
            self.log_test("Basic Tax Calculation", False, str(e))
            return False

    def test_tax_calculation_multiple_brackets(self):
        """Test tax calculation across multiple brackets"""
        try:
            payload = {
                "income_sources": [
                    {"name": "Sales Revenue", "amount": 15000000},
                    {"name": "Service Income", "amount": 5000000}
                ]
            }
            response = requests.post(f"{self.base_url}/calculate-tax", json=payload)
            
            if response.status_code != 200:
                self.log_test("Multiple Brackets Tax Calculation", False, f"Status: {response.status_code}")
                return False
            
            data = response.json()
            total_income = data["total_income"]
            total_tax = data["total_tax"]
            
            # Verify total income
            expected_income = 20000000
            if total_income != expected_income:
                self.log_test("Multiple Brackets Tax Calculation", False, f"Expected income: {expected_income}, got: {total_income}")
                return False
            
            # Calculate expected tax manually for 20M income
            # First 800k: 0%
            # Next 2.2M (800k to 3M): 15% = 330,000
            # Next 9M (3M to 12M): 18% = 1,620,000  
            # Next 8M (12M to 20M): 21% = 1,680,000
            # Total expected: 3,630,000
            expected_tax = 3630000
            
            if abs(total_tax - expected_tax) > 0.01:
                self.log_test("Multiple Brackets Tax Calculation", False, f"Expected tax: {expected_tax}, got: {total_tax}")
                return False
            
            self.log_test("Multiple Brackets Tax Calculation", True, f"Tax calculated correctly: ₦{total_tax:,.2f}")
            return True
            
        except Exception as e:
            self.log_test("Multiple Brackets Tax Calculation", False, str(e))
            return False

    def test_tax_calculation_high_income(self):
        """Test tax calculation for very high income (above 50M)"""
        try:
            payload = {
                "income_sources": [
                    {"name": "Business Income", "amount": 60000000}
                ]
            }
            response = requests.post(f"{self.base_url}/calculate-tax", json=payload)
            
            if response.status_code != 200:
                self.log_test("High Income Tax Calculation", False, f"Status: {response.status_code}")
                return False
            
            data = response.json()
            total_tax = data["total_tax"]
            
            # Calculate expected tax for 60M income
            # First 800k: 0%
            # Next 2.2M: 15% = 330,000
            # Next 9M: 18% = 1,620,000
            # Next 13M: 21% = 2,730,000
            # Next 25M: 23% = 5,750,000
            # Next 10M: 25% = 2,500,000
            # Total: 12,930,000
            expected_tax = 12930000
            
            if abs(total_tax - expected_tax) > 0.01:
                self.log_test("High Income Tax Calculation", False, f"Expected tax: {expected_tax}, got: {total_tax}")
                return False
            
            self.log_test("High Income Tax Calculation", True, f"Tax calculated correctly: ₦{total_tax:,.2f}")
            return True
            
        except Exception as e:
            self.log_test("High Income Tax Calculation", False, str(e))
            return False

    def test_tax_calculation_below_threshold(self):
        """Test tax calculation for income below tax threshold"""
        try:
            payload = {
                "income_sources": [
                    {"name": "Small Business", "amount": 500000}
                ]
            }
            response = requests.post(f"{self.base_url}/calculate-tax", json=payload)
            
            if response.status_code != 200:
                self.log_test("Below Threshold Tax Calculation", False, f"Status: {response.status_code}")
                return False
            
            data = response.json()
            total_tax = data["total_tax"]
            
            # Income below 800k should have 0 tax
            if total_tax != 0:
                self.log_test("Below Threshold Tax Calculation", False, f"Expected tax: 0, got: {total_tax}")
                return False
            
            self.log_test("Below Threshold Tax Calculation", True, "No tax for income below threshold")
            return True
            
        except Exception as e:
            self.log_test("Below Threshold Tax Calculation", False, str(e))
            return False

    def test_get_calculations_empty(self):
        """Test getting calculations when none exist"""
        try:
            response = requests.get(f"{self.base_url}/calculations")
            success = response.status_code == 200
            
            if success:
                data = response.json()
                if isinstance(data, list):
                    self.log_test("Get Calculations (Empty)", True, f"Returned {len(data)} calculations")
                else:
                    self.log_test("Get Calculations (Empty)", False, "Response is not a list")
                    success = False
            else:
                self.log_test("Get Calculations (Empty)", False, f"Status: {response.status_code}")
            
            return success
            
        except Exception as e:
            self.log_test("Get Calculations (Empty)", False, str(e))
            return False

    def test_calculation_persistence(self):
        """Test that calculations are saved and can be retrieved"""
        try:
            # First, create a calculation
            payload = {
                "income_sources": [
                    {"name": "Test Income", "amount": 2000000}
                ]
            }
            calc_response = requests.post(f"{self.base_url}/calculate-tax", json=payload)
            
            if calc_response.status_code != 200:
                self.log_test("Calculation Persistence", False, f"Failed to create calculation: {calc_response.status_code}")
                return False
            
            calc_data = calc_response.json()
            calc_id = calc_data["id"]
            
            # Now retrieve all calculations
            get_response = requests.get(f"{self.base_url}/calculations")
            
            if get_response.status_code != 200:
                self.log_test("Calculation Persistence", False, f"Failed to get calculations: {get_response.status_code}")
                return False
            
            calculations = get_response.json()
            
            # Check if our calculation is in the list
            found = any(calc["id"] == calc_id for calc in calculations)
            
            if not found:
                self.log_test("Calculation Persistence", False, "Calculation not found in history")
                return False
            
            # Test getting specific calculation
            specific_response = requests.get(f"{self.base_url}/calculations/{calc_id}")
            
            if specific_response.status_code != 200:
                self.log_test("Calculation Persistence", False, f"Failed to get specific calculation: {specific_response.status_code}")
                return False
            
            specific_data = specific_response.json()
            
            if specific_data["id"] != calc_id:
                self.log_test("Calculation Persistence", False, "Retrieved calculation has wrong ID")
                return False
            
            self.log_test("Calculation Persistence", True, f"Calculation saved and retrieved successfully")
            return True
            
        except Exception as e:
            self.log_test("Calculation Persistence", False, str(e))
            return False

    def test_delete_calculation(self):
        """Test deleting a calculation"""
        try:
            # First, create a calculation
            payload = {
                "income_sources": [
                    {"name": "Delete Test", "amount": 1500000}
                ]
            }
            calc_response = requests.post(f"{self.base_url}/calculate-tax", json=payload)
            
            if calc_response.status_code != 200:
                self.log_test("Delete Calculation", False, f"Failed to create calculation: {calc_response.status_code}")
                return False
            
            calc_data = calc_response.json()
            calc_id = calc_data["id"]
            
            # Delete the calculation
            delete_response = requests.delete(f"{self.base_url}/calculations/{calc_id}")
            
            if delete_response.status_code != 200:
                self.log_test("Delete Calculation", False, f"Failed to delete calculation: {delete_response.status_code}")
                return False
            
            # Verify it's deleted by trying to get it
            get_response = requests.get(f"{self.base_url}/calculations/{calc_id}")
            
            if get_response.status_code != 404:
                self.log_test("Delete Calculation", False, f"Calculation still exists after deletion: {get_response.status_code}")
                return False
            
            self.log_test("Delete Calculation", True, "Calculation deleted successfully")
            return True
            
        except Exception as e:
            self.log_test("Delete Calculation", False, str(e))
            return False

    def test_invalid_calculation_request(self):
        """Test error handling for invalid requests"""
        try:
            # Test empty income sources
            payload = {"income_sources": []}
            response = requests.post(f"{self.base_url}/calculate-tax", json=payload)
            
            # Should still work but return 0 values
            if response.status_code == 200:
                data = response.json()
                if data["total_income"] == 0 and data["total_tax"] == 0:
                    self.log_test("Invalid Request Handling", True, "Empty income sources handled correctly")
                    return True
                else:
                    self.log_test("Invalid Request Handling", False, "Empty income sources not handled correctly")
                    return False
            else:
                self.log_test("Invalid Request Handling", False, f"Unexpected status: {response.status_code}")
                return False
            
        except Exception as e:
            self.log_test("Invalid Request Handling", False, str(e))
            return False

    def run_all_tests(self):
        """Run all backend tests"""
        print("🚀 Starting Nigerian Tax Calculator Backend Tests")
        print(f"📍 Testing API at: {self.base_url}")
        print("=" * 60)
        
        # Run all tests
        tests = [
            self.test_api_root,
            self.test_tax_calculation_basic,
            self.test_tax_calculation_below_threshold,
            self.test_tax_calculation_multiple_brackets,
            self.test_tax_calculation_high_income,
            self.test_get_calculations_empty,
            self.test_calculation_persistence,
            self.test_delete_calculation,
            self.test_invalid_calculation_request
        ]
        
        for test in tests:
            test()
            print()
        
        # Print summary
        print("=" * 60)
        print(f"📊 Test Summary: {self.tests_passed}/{self.tests_run} tests passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return True
        else:
            print("⚠️  Some tests failed!")
            return False

def main():
    tester = NigerianTaxCalculatorTester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())