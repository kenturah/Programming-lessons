import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, X, Calculator, TrendingUp, DollarSign, Trash2, History } from "lucide-react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import TaxBreakdownChart from "@/components/TaxBreakdownChart";
import { API } from "@/App";

const incomeCategories = [
  "Sales Revenue",
  "Service Income",
  "Rental Income",
  "Investment Income",
  "Commission",
  "Other Income"
];

const Dashboard = () => {
  const navigate = useNavigate();
  const [incomeSources, setIncomeSources] = useState([{ name: "", amount: "" }]);
  const [calculation, setCalculation] = useState(null);
  const [isCalculating, setIsCalculating] = useState(false);

  const addIncomeSource = () => {
    setIncomeSources([...incomeSources, { name: "", amount: "" }]);
  };

  const removeIncomeSource = (index) => {
    const newSources = incomeSources.filter((_, i) => i !== index);
    setIncomeSources(newSources.length > 0 ? newSources : [{ name: "", amount: "" }]);
  };

  const updateIncomeSource = (index, field, value) => {
    const newSources = [...incomeSources];
    newSources[index][field] = value;
    setIncomeSources(newSources);
  };

  const calculateTax = async () => {
    // Validate inputs
    const validSources = incomeSources.filter(s => s.name && s.amount && parseFloat(s.amount) > 0);
    
    if (validSources.length === 0) {
      toast.error("Please add at least one income source with a valid amount");
      return;
    }

    setIsCalculating(true);
    
    try {
      const payload = {
        income_sources: validSources.map(s => ({
          name: s.name,
          amount: parseFloat(s.amount)
        }))
      };

      const response = await axios.post(`${API}/calculate-tax`, payload);
      setCalculation(response.data);
      toast.success("Tax calculated successfully!");
    } catch (error) {
      console.error("Error calculating tax:", error);
      toast.error("Failed to calculate tax. Please try again.");
    } finally {
      setIsCalculating(false);
    }
  };

  const resetCalculator = () => {
    setIncomeSources([{ name: "", amount: "" }]);
    setCalculation(null);
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 2
    }).format(value);
  };

  return (
    <div className="min-h-screen bg-off-white">
      {/* Header */}
      <header className="bg-deep-forest text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-4xl font-display font-bold tracking-tight" data-testid="app-title">
                Nigerian Tax Calculator
              </h1>
              <p className="text-lime-100 mt-2 text-lg font-body" data-testid="app-subtitle">
                Personal Income Tax Calculator - New 2025 Tax Law
              </p>
            </div>
            <Button
              onClick={() => navigate('/history')}
              className="bg-electric-lime text-deep-forest hover:bg-lime-hover font-medium"
              data-testid="history-nav-button"
            >
              <History className="mr-2 h-4 w-4" />
              View History
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          {/* Left Column - Income Entry */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4 }}
          >
            <Card className="shadow-lg border-2 border-gray-200" data-testid="income-entry-card">
              <CardHeader className="bg-gray-50">
                <CardTitle className="text-2xl font-display text-deep-forest flex items-center">
                  <Calculator className="mr-2 h-6 w-6" />
                  Income Sources
                </CardTitle>
                <CardDescription className="text-base">
                  Add all your income sources for accurate tax calculation
                </CardDescription>
              </CardHeader>
              <CardContent className="p-8 space-y-6">
                <AnimatePresence mode="popLayout">
                  {incomeSources.map((source, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-3 p-4 bg-gray-50 rounded-sm border border-gray-200"
                      data-testid={`income-source-${index}`}
                    >
                      <div className="flex justify-between items-center">
                        <label className="text-sm font-medium text-gray-700">
                          Income Source {index + 1}
                        </label>
                        {incomeSources.length > 1 && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeIncomeSource(index)}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            data-testid={`remove-income-${index}`}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                      <Input
                        placeholder="Select or enter income type"
                        list={`income-categories-${index}`}
                        value={source.name}
                        onChange={(e) => updateIncomeSource(index, 'name', e.target.value)}
                        className="shadow-inner bg-white"
                        data-testid={`income-name-${index}`}
                      />
                      <datalist id={`income-categories-${index}`}>
                        {incomeCategories.map((cat) => (
                          <option key={cat} value={cat} />
                        ))}
                      </datalist>
                      <Input
                        type="number"
                        placeholder="Amount (₦)"
                        value={source.amount}
                        onChange={(e) => updateIncomeSource(index, 'amount', e.target.value)}
                        className="shadow-inner bg-white font-mono"
                        min="0"
                        step="0.01"
                        data-testid={`income-amount-${index}`}
                      />
                    </motion.div>
                  ))}
                </AnimatePresence>

                <Button
                  onClick={addIncomeSource}
                  variant="outline"
                  className="w-full border-2 border-dashed border-deep-forest text-deep-forest hover:bg-deep-forest hover:text-white"
                  data-testid="add-income-button"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add Another Income Source
                </Button>

                <Separator className="my-6" />

                <div className="flex gap-4">
                  <Button
                    onClick={calculateTax}
                    disabled={isCalculating}
                    className="flex-1 bg-deep-forest text-white hover:bg-forest-hover h-12 text-lg font-medium"
                    data-testid="calculate-tax-button"
                  >
                    {isCalculating ? "Calculating..." : "Calculate Tax"}
                  </Button>
                  <Button
                    onClick={resetCalculator}
                    variant="outline"
                    className="border-2 border-gray-300"
                    data-testid="reset-button"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Right Column - Results */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4 }}
          >
            {calculation ? (
              <div className="space-y-6">
                {/* Summary Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Card className="shadow-lg card-hover" data-testid="total-income-card">
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-gray-600 font-medium">Total Income</p>
                          <p className="text-2xl font-mono font-bold text-deep-forest mt-1">
                            {formatCurrency(calculation.total_income)}
                          </p>
                        </div>
                        <TrendingUp className="h-8 w-8 text-deep-forest" />
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="shadow-lg card-hover" data-testid="total-tax-card">
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-gray-600 font-medium">Total Tax</p>
                          <p className="text-2xl font-mono font-bold text-red-600 mt-1">
                            {formatCurrency(calculation.total_tax)}
                          </p>
                        </div>
                        <DollarSign className="h-8 w-8 text-red-600" />
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="shadow-lg card-hover" data-testid="net-income-card">
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-gray-600 font-medium">Net Income</p>
                          <p className="text-2xl font-mono font-bold text-electric-lime mt-1">
                            {formatCurrency(calculation.net_income)}
                          </p>
                        </div>
                        <TrendingUp className="h-8 w-8 text-electric-lime" />
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Tax Breakdown Chart */}
                <Card className="shadow-lg" data-testid="tax-breakdown-card">
                  <CardHeader>
                    <CardTitle className="text-xl font-display text-deep-forest">
                      Tax Breakdown by Bracket
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <TaxBreakdownChart breakdown={calculation.breakdown} />
                  </CardContent>
                </Card>

                {/* Detailed Breakdown Table */}
                <Card className="shadow-lg" data-testid="detailed-breakdown-card">
                  <CardHeader>
                    <CardTitle className="text-xl font-display text-deep-forest">
                      Detailed Tax Calculation
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {calculation.breakdown.map((item, index) => (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.1 }}
                          className="p-4 bg-gray-50 rounded-sm border-l-4 border-deep-forest"
                          data-testid={`breakdown-item-${index}`}
                        >
                          <div className="flex justify-between items-start mb-2">
                            <h4 className="font-semibold text-deep-forest">{item.bracket}</h4>
                            <span className="text-sm bg-electric-lime text-deep-forest px-2 py-1 rounded font-mono">
                              {(item.rate * 100).toFixed(0)}%
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                              <p className="text-gray-600">Taxable Amount</p>
                              <p className="font-mono font-medium">{formatCurrency(item.taxable_amount)}</p>
                            </div>
                            <div>
                              <p className="text-gray-600">Tax</p>
                              <p className="font-mono font-medium text-red-600">{formatCurrency(item.tax)}</p>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <Card className="shadow-lg h-full flex items-center justify-center" data-testid="empty-state-card">
                <CardContent className="text-center p-12">
                  <Calculator className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-xl font-display text-gray-600 mb-2">
                    No Calculation Yet
                  </h3>
                  <p className="text-gray-500">
                    Enter your income sources and click "Calculate Tax" to see your tax breakdown
                  </p>
                </CardContent>
              </Card>
            )}
          </motion.div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;