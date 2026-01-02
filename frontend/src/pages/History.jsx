import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Trash2, Calendar, TrendingUp, DollarSign } from "lucide-react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { API } from "@/App";

const History = () => {
  const navigate = useNavigate();
  const [calculations, setCalculations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchCalculations();
  }, []);

  const fetchCalculations = async () => {
    try {
      const response = await axios.get(`${API}/calculations`);
      setCalculations(response.data);
    } catch (error) {
      console.error("Error fetching calculations:", error);
      toast.error("Failed to load calculation history");
    } finally {
      setIsLoading(false);
    }
  };

  const deleteCalculation = async (id) => {
    try {
      await axios.delete(`${API}/calculations/${id}`);
      setCalculations(calculations.filter(calc => calc.id !== id));
      toast.success("Calculation deleted successfully");
    } catch (error) {
      console.error("Error deleting calculation:", error);
      toast.error("Failed to delete calculation");
    }
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 2
    }).format(value);
  };

  const formatDate = (timestamp) => {
    return new Date(timestamp).toLocaleString('en-NG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="min-h-screen bg-off-white">
      {/* Header */}
      <header className="bg-deep-forest text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="flex items-center gap-4">
            <Button
              onClick={() => navigate('/')}
              variant="ghost"
              className="text-white hover:bg-forest-hover"
              data-testid="back-button"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-4xl font-display font-bold tracking-tight" data-testid="history-title">
                Calculation History
              </h1>
              <p className="text-lime-100 mt-2 text-lg font-body">
                View and manage your past tax calculations
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-10">
        {isLoading ? (
          <div className="flex justify-center items-center h-64" data-testid="loading-state">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-deep-forest"></div>
          </div>
        ) : calculations.length === 0 ? (
          <Card className="shadow-lg" data-testid="empty-history-card">
            <CardContent className="text-center p-12">
              <Calendar className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-xl font-display text-gray-600 mb-2">
                No Calculation History
              </h3>
              <p className="text-gray-500 mb-6">
                You haven't made any tax calculations yet
              </p>
              <Button
                onClick={() => navigate('/')}
                className="bg-deep-forest text-white hover:bg-forest-hover"
                data-testid="start-calculating-button"
              >
                Start Calculating
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {calculations.map((calc, index) => (
              <motion.div
                key={calc.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                data-testid={`calculation-item-${index}`}
              >
                <Card className="shadow-lg card-hover">
                  <CardHeader className="bg-gray-50">
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-xl font-display text-deep-forest flex items-center gap-2">
                          <Calendar className="h-5 w-5" />
                          {formatDate(calc.timestamp)}
                        </CardTitle>
                        <p className="text-sm text-gray-600 mt-1">
                          {calc.income_sources.length} income source(s)
                        </p>
                      </div>
                      <Button
                        onClick={() => deleteCalculation(calc.id)}
                        variant="ghost"
                        size="sm"
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        data-testid={`delete-calculation-${index}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="p-6">
                    {/* Income Sources */}
                    <div className="mb-6">
                      <h4 className="font-semibold text-deep-forest mb-3">Income Sources:</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {calc.income_sources.map((source, idx) => (
                          <div
                            key={idx}
                            className="p-3 bg-gray-50 rounded-sm border border-gray-200"
                            data-testid={`income-source-history-${index}-${idx}`}
                          >
                            <p className="text-sm text-gray-600">{source.name}</p>
                            <p className="text-lg font-mono font-medium text-deep-forest">
                              {formatCurrency(source.amount)}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <Separator className="my-6" />

                    {/* Summary */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="p-4 bg-blue-50 rounded-sm" data-testid={`total-income-history-${index}`}>
                        <div className="flex items-center gap-2 mb-2">
                          <TrendingUp className="h-5 w-5 text-blue-600" />
                          <p className="text-sm text-gray-600 font-medium">Total Income</p>
                        </div>
                        <p className="text-xl font-mono font-bold text-blue-600">
                          {formatCurrency(calc.total_income)}
                        </p>
                      </div>

                      <div className="p-4 bg-red-50 rounded-sm" data-testid={`total-tax-history-${index}`}>
                        <div className="flex items-center gap-2 mb-2">
                          <DollarSign className="h-5 w-5 text-red-600" />
                          <p className="text-sm text-gray-600 font-medium">Total Tax</p>
                        </div>
                        <p className="text-xl font-mono font-bold text-red-600">
                          {formatCurrency(calc.total_tax)}
                        </p>
                      </div>

                      <div className="p-4 bg-lime-50 rounded-sm" data-testid={`net-income-history-${index}`}>
                        <div className="flex items-center gap-2 mb-2">
                          <TrendingUp className="h-5 w-5 text-lime-600" />
                          <p className="text-sm text-gray-600 font-medium">Net Income</p>
                        </div>
                        <p className="text-xl font-mono font-bold text-lime-600">
                          {formatCurrency(calc.net_income)}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default History;