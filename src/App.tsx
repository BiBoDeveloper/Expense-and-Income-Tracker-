import React, { useState, useEffect } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
  collection,
  query,
  where,
  onSnapshot,
  addDoc,
  deleteDoc,
  doc,
  setDoc,
  updateDoc,
  serverTimestamp,
  Timestamp,
  writeBatch
} from 'firebase/firestore';
import {
  Plus,
  Trash2,
  Calendar,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Scale,
  LogOut,
  ChevronRight,
  ChevronLeft,
  Search,
  Filter,
  Sparkles,
  Sliders,
  AlertCircle,
  Info,
  PieChart as PieIcon,
  BarChart2,
  CheckCircle2,
  User,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  PlusCircle,
  PiggyBank,
  Target
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { auth, db } from './firebase';
import { Transaction, Budget, SavingsGoal, TransactionType, CATEGORIES } from './types';
import AuthView from './components/AuthView';
import CategoryIcon from './components/CategoryIcon';

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);

  // Core Data
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [dataLoading, setDataLoading] = useState(false);

  // Active form states
  const [txType, setTxType] = useState<TransactionType>(TransactionType.EXPENSE);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [description, setDescription] = useState('');
  const [formSubmitting, setFormSubmitting] = useState(false);

  // Budget form states
  const [budgetCategory, setBudgetCategory] = useState('');
  const [budgetLimit, setBudgetLimit] = useState('');
  const [budgetMonth, setBudgetMonth] = useState(new Date().toISOString().slice(0, 7)); // YYYY-MM
  const [budgetSubmitting, setBudgetSubmitting] = useState(false);

  // Filter & Search States
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterType, setFilterType] = useState<'all' | TransactionType>('all');
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7)); // YYYY-MM

  // Savings goals states
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>([]);
  const [goalName, setGoalName] = useState('');
  const [goalTargetAmount, setGoalTargetAmount] = useState('');
  const [goalCurrentAmount, setGoalCurrentAmount] = useState('0');
  const [goalTargetDate, setGoalTargetDate] = useState('');
  const [goalSubmitting, setGoalSubmitting] = useState(false);

  // Manage individual goal savings action
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null);
  const [savingsAmount, setSavingsAmount] = useState('');
  const [savingsActionType, setSavingsActionType] = useState<'deposit' | 'withdraw'>('deposit');
  const [savingsUpdating, setSavingsUpdating] = useState(false);

  // UI state
  const [activeReportTab, setActiveReportTab] = useState<'trend' | 'distribution'>('trend');
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [sampleLoading, setSampleLoading] = useState(false);
  const [deletingTxId, setDeletingTxId] = useState<string | null>(null);

  // Listen to Auth State
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Set default category when transaction type changes
  useEffect(() => {
    const defaultCat = Object.values(CATEGORIES).find(c => c.type === txType);
    if (defaultCat) {
      setCategory(defaultCat.name);
    }
  }, [txType]);

  // Set default budget category on load
  useEffect(() => {
    const defaultExpCat = Object.values(CATEGORIES).find(c => c.type === TransactionType.EXPENSE);
    if (defaultExpCat) {
      setBudgetCategory(defaultExpCat.name);
    }
  }, []);

  // Listen to Firestore data when user is logged in
  useEffect(() => {
    if (!user) return;

    setDataLoading(true);

    // Subscribe to Transactions
    const qTx = query(collection(db, 'transactions'), where('userId', '==', user.uid));
    const unsubscribeTx = onSnapshot(qTx, (snapshot) => {
      const txList: Transaction[] = [];
      snapshot.forEach((docSnapshot) => {
        const data = docSnapshot.data();
        const createdAt = data.createdAt instanceof Timestamp ? data.createdAt.toDate().toISOString() : new Date().toISOString();
        const updatedAt = data.updatedAt instanceof Timestamp ? data.updatedAt.toDate().toISOString() : new Date().toISOString();
        txList.push({
          id: docSnapshot.id,
          ...data,
          createdAt,
          updatedAt
        } as Transaction);
      });
      // Sort transactions by date descending, then createdAt descending
      txList.sort((a, b) => {
        const dateCompare = b.date.localeCompare(a.date);
        if (dateCompare !== 0) return dateCompare;
        return b.createdAt.localeCompare(a.createdAt);
      });
      setTransactions(txList);
      setDataLoading(false);
    }, (error) => {
      console.error("Firestore transactions error:", error);
      setErrorMessage("Failed to sync transactions database.");
      setDataLoading(false);
    });

    // Subscribe to Budgets
    const qBudget = query(collection(db, 'budgets'), where('userId', '==', user.uid));
    const unsubscribeBudget = onSnapshot(qBudget, (snapshot) => {
      const budgetList: Budget[] = [];
      snapshot.forEach((docSnapshot) => {
        const data = docSnapshot.data();
        const createdAt = data.createdAt instanceof Timestamp ? data.createdAt.toDate().toISOString() : new Date().toISOString();
        const updatedAt = data.updatedAt instanceof Timestamp ? data.updatedAt.toDate().toISOString() : new Date().toISOString();
        budgetList.push({
          id: docSnapshot.id,
          ...data,
          createdAt,
          updatedAt
        } as Budget);
      });
      setBudgets(budgetList);
    }, (error) => {
      console.error("Firestore budgets error:", error);
    });

    // Subscribe to Savings Goals
    const qSavings = query(collection(db, 'savings_goals'), where('userId', '==', user.uid));
    const unsubscribeSavings = onSnapshot(qSavings, (snapshot) => {
      const goalsList: SavingsGoal[] = [];
      snapshot.forEach((docSnapshot) => {
        const data = docSnapshot.data();
        const createdAt = data.createdAt instanceof Timestamp ? data.createdAt.toDate().toISOString() : new Date().toISOString();
        const updatedAt = data.updatedAt instanceof Timestamp ? data.updatedAt.toDate().toISOString() : new Date().toISOString();
        goalsList.push({
          id: docSnapshot.id,
          ...data,
          createdAt,
          updatedAt
        } as SavingsGoal);
      });
      setSavingsGoals(goalsList);
    }, (error) => {
      console.error("Firestore savings goals error:", error);
    });

    return () => {
      unsubscribeTx();
      unsubscribeBudget();
      unsubscribeSavings();
    };
  }, [user]);

  // Temporary message banners
  const showSuccess = (msg: string) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(''), 4000);
  };

  const showError = (msg: string) => {
    setErrorMessage(msg);
    setTimeout(() => setErrorMessage(''), 4000);
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error(err);
    }
  };

  // Add Transaction
  const handleAddTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFormattedNumber(amount);
    if (!amount || parsedAmount <= 0) {
      showError('ກະລຸນາປ້ອນຈຳນວນເງິນທີ່ຖືກຕ້ອງ ແລະ ຫຼາຍກວ່າ 0');
      return;
    }

    setFormSubmitting(true);
    setErrorMessage('');

    try {
      await addDoc(collection(db, 'transactions'), {
        userId: user.uid,
        amount: parsedAmount,
        type: txType,
        category,
        date,
        description: description.trim() || `${category} Record`,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      // Reset form (keep date for faster successive records)
      setAmount('');
      setDescription('');
      showSuccess(`ບັນທຶກ ${txType === TransactionType.INCOME ? 'ລາຍຮັບ' : 'ລາຍຈ່າຍ'} ຈຳນວນ ${formatCurrency(parsedAmount)} ສຳເລັດແລ້ວ!`);
    } catch (err: any) {
      console.error("Error creating transaction:", err);
      showError(`Database write refused: ${err.message || 'Permission denied'}`);
    } finally {
      setFormSubmitting(false);
    }
  };

  // Delete Transaction
  const handleDeleteTransaction = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'transactions', id));
      showSuccess('ລຶບລາຍການທຸລະກຳສຳເລັດແລ້ວ');
      setDeletingTxId(null);
    } catch (err: any) {
      console.error("Error deleting transaction:", err);
      showError('ບໍ່ສາມາດລຶບຂໍ້ມູນຈາກລະບົບໄດ້: ' + (err.message || ''));
    }
  };

  // Create Savings Goal
  const handleCreateSavingsGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!goalName.trim()) {
      showError('ກະລຸນາໃສ່ຊື່ເປົ້າໝາຍການອອມ');
      return;
    }
    const target = parseFormattedNumber(goalTargetAmount);
    if (target <= 0) {
      showError('ກະລຸນາໃສ່ຈຳນວນເງິນເປົ້າໝາຍທີ່ຖືກຕ້ອງ');
      return;
    }
    const current = parseFormattedNumber(goalCurrentAmount);
    if (current < 0) {
      showError('ກະລຸນາໃສ່ຈຳນວນເງິນອອມປັດຈຸບັນທີ່ຖືກຕ້ອງ');
      return;
    }

    setGoalSubmitting(true);
    try {
      await addDoc(collection(db, 'savings_goals'), {
        userId: user.uid,
        name: goalName.trim(),
        targetAmount: target,
        currentAmount: current,
        targetDate: goalTargetDate || '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      showSuccess('ສ້າງເປົ້າໝາຍການອອມເງິນສຳເລັດແລ້ວ!');
      setGoalName('');
      setGoalTargetAmount('');
      setGoalCurrentAmount('0');
      setGoalTargetDate('');
    } catch (err: any) {
      console.error("Error creating savings goal:", err);
      showError('ບໍ່ສາມາດສ້າງເປົ້າໝາຍການອອມໄດ້: ' + (err.message || ''));
    } finally {
      setGoalSubmitting(false);
    }
  };

  // Update Savings Goal Amount (Deposit or Withdraw)
  const handleUpdateGoalProgress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedGoalId) return;
    const amountVal = parseFormattedNumber(savingsAmount);
    if (amountVal <= 0) {
      showError('ກະລຸນາໃສ່ຈຳນວນເງິນທີ່ຖືກຕ້ອງ');
      return;
    }

    const goal = savingsGoals.find(g => g.id === selectedGoalId);
    if (!goal) return;

    let newAmount = goal.currentAmount;
    if (savingsActionType === 'deposit') {
      newAmount += amountVal;
    } else {
      if (amountVal > goal.currentAmount) {
        showError('ຈຳນວນເງິນຖອນຫຼາຍກວ່າເງິນອອມທີ່ມີຢູ່!');
        return;
      }
      newAmount -= amountVal;
    }

    setSavingsUpdating(true);
    try {
      await updateDoc(doc(db, 'savings_goals', selectedGoalId), {
        currentAmount: newAmount,
        updatedAt: serverTimestamp()
      });
      showSuccess(savingsActionType === 'deposit' ? 'ຝາກເງິນອອມສຳເລັດແລ້ວ!' : 'ຖອນເງິນອອມສຳເລັດແລ້ວ!');
      setSelectedGoalId(null);
      setSavingsAmount('');
    } catch (err: any) {
      console.error("Error updating savings goal progress:", err);
      showError('ບໍ່ສາມາດອັບເດດຂໍ້ມູນເງິນອອມໄດ້: ' + (err.message || ''));
    } finally {
      setSavingsUpdating(false);
    }
  };

  // Delete Savings Goal
  const handleDeleteSavingsGoal = async (id: string) => {
    if (!confirm('ທ່ານແນ່ໃຈບໍ່ວ່າຕ້ອງການລຶບເປົ້າໝາຍການອອມນີ້?')) return;
    try {
      await deleteDoc(doc(db, 'savings_goals', id));
      showSuccess('ລຶບເປົ້າໝາຍການອອມສຳເລັດແລ້ວ');
    } catch (err: any) {
      console.error("Error deleting savings goal:", err);
      showError('ບໍ່ສາມາດລຶບເປົ້າໝາຍການອອມໄດ້: ' + (err.message || ''));
    }
  };

  // Set Budget
  const handleSetBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedLimit = parseFormattedNumber(budgetLimit);
    if (!budgetLimit || parsedLimit < 0) {
      showError('ກະລຸນາປ້ອນວົງເງິນທີ່ຖືກຕ້ອງ');
      return;
    }

    setBudgetSubmitting(true);

    // Deterministic ID format: {userId}_{month}_{category}
    // Ensures clean unique constraint in security rules and logic
    const budgetId = `${user.uid}_${budgetMonth}_${budgetCategory}`.replace(/[^a-zA-Z0-9_\-]/g, '_');

    try {
      await setDoc(doc(db, 'budgets', budgetId), {
        userId: user.uid,
        category: budgetCategory,
        limit: parsedLimit,
        month: budgetMonth,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      setBudgetLimit('');
      const catLao = CATEGORIES[budgetCategory]?.laoName || budgetCategory;
      showSuccess(`ອັບເດດວົງເງິນງົບປະມານຂອງ ${catLao} ເປັນ ${formatCurrency(parsedLimit)} ສຳເລັດແລ້ວ!`);
    } catch (err: any) {
      console.error("Error writing budget:", err);
      showError(`Could not save budget: ${err.message}`);
    } finally {
      setBudgetSubmitting(false);
    }
  };

  // Delete Budget limit
  const handleDeleteBudget = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'budgets', id));
      showSuccess('Category budget limit removed.');
    } catch (err) {
      console.error(err);
      showError('Failed to delete budget limit.');
    }
  };

  // Load realistic mock sample data to show visual reports immediately
  const handleLoadSampleData = async () => {
    if (sampleLoading) return;
    setSampleLoading(true);
    showSuccess('Generating realistic 3-month sample logs...');

    try {
      const batch = writeBatch(db);
      const now = new Date();
      const currentYearMonth = now.toISOString().slice(0, 7); // e.g. "2026-07"
      
      // Derive previous 2 months
      const getPrevMonthString = (offsetMonths: number) => {
        const d = new Date();
        d.setMonth(d.getMonth() - offsetMonths);
        return d.toISOString().slice(0, 7);
      };
      
      const prev1Month = getPrevMonthString(1); // "2026-06"
      const prev2Month = getPrevMonthString(2); // "2026-05"

      // Sample transactions template list
      const samples = [
        // May
        { type: TransactionType.INCOME, amount: 4800, category: 'Salary', date: `${prev2Month}-01`, description: 'Monthly Corporate Salary' },
        { type: TransactionType.INCOME, amount: 650, category: 'Freelance', date: `${prev2Month}-12`, description: 'Landing Page UI' },
        { type: TransactionType.EXPENSE, amount: 1500, category: 'Rent', date: `${prev2Month}-02`, description: 'Apartment Rent' },
        { type: TransactionType.EXPENSE, amount: 420, category: 'Food', date: `${prev2Month}-05`, description: 'Weekly Groceries & Dining' },
        { type: TransactionType.EXPENSE, amount: 120, category: 'Utilities', date: `${prev2Month}-10`, description: 'Electric & Internet bills' },
        { type: TransactionType.EXPENSE, amount: 180, category: 'Transport', date: `${prev2Month}-14`, description: 'Gasoline & Subway' },
        { type: TransactionType.EXPENSE, amount: 250, category: 'Shopping', date: `${prev2Month}-20`, description: 'Summer Wardrobe Clothes' },
        { type: TransactionType.EXPENSE, amount: 80, category: 'Entertainment', date: `${prev2Month}-25`, description: 'Cinema & Concert tickets' },

        // June
        { type: TransactionType.INCOME, amount: 5000, category: 'Salary', date: `${prev1Month}-01`, description: 'Monthly Corporate Salary' },
        { type: TransactionType.INCOME, amount: 980, category: 'Freelance', date: `${prev1Month}-18`, description: 'E-Commerce backend consultant' },
        { type: TransactionType.INCOME, amount: 150, category: 'Investment', date: `${prev1Month}-22`, description: 'Stock Dividend payout' },
        { type: TransactionType.EXPENSE, amount: 1500, category: 'Rent', date: `${prev1Month}-02`, description: 'Apartment Rent' },
        { type: TransactionType.EXPENSE, amount: 480, category: 'Food', date: `${prev1Month}-04`, description: 'Wholefoods & Local Dining' },
        { type: TransactionType.EXPENSE, amount: 160, category: 'Utilities', date: `${prev1Month}-10`, description: 'Electricity & Water utilities' },
        { type: TransactionType.EXPENSE, amount: 140, category: 'Transport', date: `${prev1Month}-15`, description: 'Ride sharing & Subway' },
        { type: TransactionType.EXPENSE, amount: 110, category: 'Healthcare', date: `${prev1Month}-19`, description: 'Dental Checkup' },
        { type: TransactionType.EXPENSE, amount: 350, category: 'Education', date: `${prev1Month}-24`, description: 'Next.js Advanced Course' },
        { type: TransactionType.EXPENSE, amount: 190, category: 'Entertainment', date: `${prev1Month}-27`, description: 'Theme Park Weekend' },

        // July (Current Month)
        { type: TransactionType.INCOME, amount: 5200, category: 'Salary', date: `${currentYearMonth}-01`, description: 'Monthly Corporate Salary (Raised)' },
        { type: TransactionType.INCOME, amount: 400, category: 'Gift', date: `${currentYearMonth}-02`, description: 'Birthday Gift' },
        { type: TransactionType.EXPENSE, amount: 1500, category: 'Rent', date: `${currentYearMonth}-01`, description: 'Apartment Rent' },
        { type: TransactionType.EXPENSE, amount: 280, category: 'Food', date: `${currentYearMonth}-02`, description: 'Weekly Groceries' },
        { type: TransactionType.EXPENSE, amount: 195, category: 'Utilities', date: `${currentYearMonth}-03`, description: 'Energy & broadband bills' },
        { type: TransactionType.EXPENSE, amount: 75, category: 'Transport', date: `${currentYearMonth}-02`, description: 'Car refuel' }
      ];

      // Add transactions
      for (const item of samples) {
        const docRef = doc(collection(db, 'transactions'));
        batch.set(docRef, {
          userId: user.uid,
          amount: item.amount,
          type: item.type,
          category: item.category,
          date: item.date,
          description: item.description,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }

      // Add preconfigured budgets for selected month
      const bFoodRef = doc(db, 'budgets', `${user.uid}_${currentYearMonth}_Food`);
      batch.set(bFoodRef, {
        userId: user.uid,
        category: 'Food',
        limit: 500,
        month: currentYearMonth,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      const bUtilRef = doc(db, 'budgets', `${user.uid}_${currentYearMonth}_Utilities`);
      batch.set(bUtilRef, {
        userId: user.uid,
        category: 'Utilities',
        limit: 220,
        month: currentYearMonth,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      const bRentRef = doc(db, 'budgets', `${user.uid}_${currentYearMonth}_Rent`);
      batch.set(bRentRef, {
        userId: user.uid,
        category: 'Rent',
        limit: 1500,
        month: currentYearMonth,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      await batch.commit();
      showSuccess('Successfully loaded rich financial demo logs!');
    } catch (err: any) {
      console.error(err);
      showError(`Error loading sample logs: ${err.message}`);
    } finally {
      setSampleLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm font-medium text-gray-500 font-mono">ກຳລັງເລີ່ມຕົ້ນລະບົບ...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthView onSuccess={() => {}} />;
  }

  // --- CALCULATIONS FOR FINANCIAL HEALTH & VISUALS ---

  // 1. Filtered Transactions for Logs view
  const filteredTransactions = transactions.filter(tx => {
    const matchesSearch = tx.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          tx.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = filterCategory === 'all' || tx.category === filterCategory;
    const matchesType = filterType === 'all' || tx.type === filterType;
    const matchesMonth = tx.date.startsWith(selectedMonth);

    return matchesSearch && matchesCategory && matchesType && matchesMonth;
  });

  // 2. Overview Metrics (Calculated based on Selected Month)
  const monthTransactions = transactions.filter(tx => tx.date.startsWith(selectedMonth));
  const totalIncome = monthTransactions
    .filter(tx => tx.type === TransactionType.INCOME)
    .reduce((sum, tx) => sum + tx.amount, 0);

  const totalExpense = monthTransactions
    .filter(tx => tx.type === TransactionType.EXPENSE)
    .reduce((sum, tx) => sum + tx.amount, 0);

  const netBalance = totalIncome - totalExpense;

  // Savings rate calculation: ((Income - Expense) / Income) * 100
  const savingsRate = totalIncome > 0 ? (netBalance / totalIncome) * 100 : 0;

  // Savings Rate health indicator label
  const getSavingsHealth = (rate: number) => {
    if (totalIncome === 0 && totalExpense > 0) return { label: 'ໃຊ້ຈ່າຍເກີນງົບ', color: 'text-red-600 bg-red-50 border-red-200' };
    if (totalIncome === 0) return { label: 'ບໍ່ມີຂໍ້ມູນລາຍຮັບ', color: 'text-gray-500 bg-gray-50 border-gray-200' };
    if (rate >= 25) return { label: 'ອັດຕາການອອມດີເລີດ', color: 'text-emerald-700 bg-emerald-50 border-emerald-200' };
    if (rate >= 10) return { label: 'ອັດຕາການອອມປົກກະຕິ', color: 'text-blue-700 bg-blue-50 border-blue-200' };
    if (rate >= 0) return { label: 'ອັດຕາການອອມຕໍ່າ', color: 'text-amber-700 bg-amber-50 border-amber-200' };
    return { label: 'ຂາດດຸນ (ລາຍຈ່າຍເກີນລາຍຮັບ)', color: 'text-red-700 bg-red-50 border-red-200' };
  };
  const savingsHealth = getSavingsHealth(savingsRate);

  // 3. Category distribution (Pie Chart Data) for the Selected Month
  const expenseByCategory = monthTransactions
    .filter(tx => tx.type === TransactionType.EXPENSE)
    .reduce((acc: Record<string, number>, tx) => {
      acc[tx.category] = (acc[tx.category] || 0) + tx.amount;
      return acc;
    }, {});

  const pieData = Object.keys(expenseByCategory).map(catName => ({
    name: catName,
    value: expenseByCategory[catName],
    color: CATEGORIES[catName]?.color || '#6B7280'
  })).sort((a, b) => b.value - a.value);

  // 4. Monthly Trend Data (Bar Chart) - Group transactions of ALL time by Month
  const trendDataMap = transactions.reduce((acc, tx) => {
    const month = tx.date.slice(0, 7); // "YYYY-MM"
    if (!acc[month]) {
      acc[month] = { month, Income: 0, Expense: 0 };
    }
    if (tx.type === TransactionType.INCOME) {
      acc[month].Income += tx.amount;
    } else {
      acc[month].Expense += tx.amount;
    }
    return acc;
  }, {} as Record<string, { month: string; Income: number; Expense: number }>);

  // Sort months chronologically
  const trendData = Object.values(trendDataMap).sort((a: any, b: any) => a.month.localeCompare(b.month)).slice(-6); // Last 6 months

  // 5. Budgets progress tracking for Selected Month
  const selectedMonthBudgets = budgets.filter(b => b.month === selectedMonth);
  const budgetProgress = selectedMonthBudgets.map(b => {
    const spent = monthTransactions
      .filter(tx => tx.type === TransactionType.EXPENSE && tx.category === b.category)
      .reduce((sum, tx) => sum + tx.amount, 0);
    const percent = b.limit > 0 ? (spent / b.limit) * 100 : 0;
    return {
      ...b,
      spent,
      percent,
      exceeded: spent > b.limit
    };
  });

  const formatCurrency = (val: number) => {
    return '₭' + new Intl.NumberFormat('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(val);
  };

  const formatNumberWithCommas = (value: string): string => {
    // Remove all characters except digits and decimal points
    const cleanValue = value.replace(/[^0-9.]/g, '');
    
    // Split into integer and fractional parts
    const parts = cleanValue.split('.');
    
    // Format the integer part with commas
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    
    // Join back together (limit to one decimal point)
    return parts.slice(0, 2).join('.');
  };

  const parseFormattedNumber = (value: string): number => {
    const cleanValue = value.replace(/,/g, '');
    const parsed = parseFloat(cleanValue);
    return isNaN(parsed) ? 0 : parsed;
  };

  const handleNumberInputChange = (value: string, setter: (val: string) => void) => {
    if (value === '') {
      setter('');
      return;
    }
    
    // Check if the user is typing a decimal dot or trailing dot
    if (value === '.' || value.endsWith('.')) {
      const dotsCount = (value.match(/\./g) || []).length;
      if (dotsCount <= 1) {
        // Keep the clean input with commas and digits intact
        const clean = value.replace(/[^0-9.,]/g, '');
        setter(clean);
        return;
      }
    }
    
    setter(formatNumberWithCommas(value));
  };

  const getMonthName = (yearMonthStr: string) => {
    if (!yearMonthStr) return '';
    const [year, month] = yearMonthStr.split('-');
    const monthIndex = Number(month) - 1;
    const laoMonths = [
      'ມັງກອນ', 'ກຸມພາ', 'ມີນາ', 'ເມສາ', 'ພຶດສະພາ', 'ມິຖຸນາ',
      'ກໍລະກົດ', 'ສິງຫາ', 'ກັນຍາ', 'ຕຸລາ', 'ພະຈິກ', 'ທັນວາ'
    ];
    return `${laoMonths[monthIndex]} ${year}`;
  };

  // Helper to jump months
  const adjustMonth = (increment: number) => {
    const [year, month] = selectedMonth.split('-');
    const dateObj = new Date(Number(year), Number(month) - 1 + increment, 1);
    setSelectedMonth(dateObj.toISOString().slice(0, 7));
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans" id="app-root">
      {/* Top Banner Message */}
      <AnimatePresence>
        {successMessage && (
          <motion.div
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50 bg-emerald-600 text-white px-5 py-3 rounded-lg shadow-lg flex items-center gap-2 border border-emerald-500 font-medium"
            id="global-success-banner"
          >
            <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
            <span>{successMessage}</span>
          </motion.div>
        )}
        {errorMessage && (
          <motion.div
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50 bg-red-600 text-white px-5 py-3 rounded-lg shadow-lg flex items-center gap-2 border border-red-500 font-medium"
            id="global-error-banner"
          >
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <span>{errorMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Elegant minimalist header */}
      <header className="bg-white border-b border-gray-200/80 sticky top-0 z-40" id="main-header">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-emerald-600 flex items-center justify-center text-white font-semibold">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-gray-950 font-display">
                WealthWise
              </h1>
              <span className="text-[10px] font-mono text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded uppercase">
                ລະບົບບັນທຶກເວລາຈິງ
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2 text-sm text-gray-600 bg-gray-100/70 border border-gray-200/40 px-3 py-1.5 rounded-full" id="user-pill">
              <User className="w-4 h-4 text-gray-400" />
              <span className="max-w-[180px] truncate font-medium">
                {user.isAnonymous ? 'ບັນຊີທົດລອງ (Guest)' : user.email}
              </span>
            </div>

            <button
              onClick={handleLogout}
              className="flex items-center gap-2 text-sm text-gray-500 hover:text-red-600 hover:bg-red-50 px-3 py-2 rounded-lg transition-colors border border-transparent hover:border-red-100"
              id="logout-btn"
              title="ອອກຈາກລະບົບ"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline font-medium">ອອກຈາກລະບົບ</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" id="dashboard-container">
        
        {/* Month Navigation & Action bar */}
        <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-gray-200" id="month-navigation-bar">
          <div className="flex flex-row items-center justify-between sm:justify-start gap-3 w-full md:w-auto" id="month-selector-group">
            <div className="flex items-center gap-1.5 mx-auto sm:mx-0">
              <button
                type="button"
                onClick={() => adjustMonth(-1)}
                className="p-2.5 sm:p-2 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 active:bg-gray-100 transition-colors flex-shrink-0"
                id="prev-month-btn"
                title="ເດືອນກ່ອນໜ້າ"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-sm sm:text-base font-bold text-gray-900 min-w-[130px] sm:min-w-[160px] text-center font-display select-none">
                {getMonthName(selectedMonth)}
              </span>
              <button
                type="button"
                onClick={() => adjustMonth(1)}
                className="p-2.5 sm:p-2 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 active:bg-gray-100 transition-colors flex-shrink-0"
                id="next-month-btn"
                title="ເດືອນຖັດໄປ"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Elegant Calendar picker button, bounding the native input hitbox to exactly 36px/40px */}
            <div className="relative flex-shrink-0">
              <button
                type="button"
                className="p-2.5 sm:p-2 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 transition-colors flex items-center justify-center w-10 h-10 sm:w-9 sm:h-9"
                title="ເລືອກເດືອນ"
              >
                <Calendar className="w-4 h-4 text-gray-500" />
              </button>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full z-10"
                id="month-picker-input"
              />
            </div>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3 w-full md:w-auto mt-2 md:mt-0">
            {transactions.length === 0 && (
              <button
                onClick={handleLoadSampleData}
                disabled={sampleLoading}
                className="flex items-center gap-2 text-xs font-semibold bg-emerald-500 hover:bg-emerald-600 text-white px-3.5 py-2.5 rounded-lg shadow-sm shadow-emerald-100 transition-colors disabled:opacity-50"
                id="load-sample-data-btn"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${sampleLoading ? 'animate-spin' : ''}`} />
                <span>ໂຫລດຂໍ້ມູນບັນທຶກຕົວຢ່າງ</span>
              </button>
            )}
            <span className="text-xs text-gray-400 font-mono ml-auto sm:ml-0">
              ການເຊື່ອມຕໍ່ສຳເລັດ
            </span>
          </div>
        </div>

        {/* 4 KPI Cards - Bento Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8" id="kpi-grid">
          {/* Total Income */}
          <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs relative overflow-hidden" id="kpi-income">
            <div className="absolute top-0 right-0 p-4 opacity-5">
              <ArrowUpRight className="w-24 h-24 text-emerald-600" />
            </div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">ລາຍຮັບປະຈຳເດືອນ</span>
              <div className="p-2 bg-emerald-50 rounded-lg text-emerald-600">
                <ArrowUpRight className="w-4 h-4" />
              </div>
            </div>
            <h3 className="text-2xl font-bold tracking-tight text-gray-950 font-display">
              {formatCurrency(totalIncome)}
            </h3>
            <p className="text-xs text-gray-400 mt-1 font-mono">ລາຍຮັບທີ່ບັນທຶກ</p>
          </div>

          {/* Total Expenses */}
          <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs relative overflow-hidden" id="kpi-expense">
            <div className="absolute top-0 right-0 p-4 opacity-5">
              <ArrowDownRight className="w-24 h-24 text-red-600" />
            </div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">ລາຍຈ່າຍປະຈຳເດືອນ</span>
              <div className="p-2 bg-red-50 rounded-lg text-red-600">
                <ArrowDownRight className="w-4 h-4" />
              </div>
            </div>
            <h3 className="text-2xl font-bold tracking-tight text-gray-950 font-display">
              {formatCurrency(totalExpense)}
            </h3>
            <p className="text-xs text-gray-400 mt-1 font-mono">ລາຍຈ່າຍທີ່ບັນທຶກ</p>
          </div>

          {/* Net Balance */}
          <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs relative overflow-hidden" id="kpi-balance">
            <div className="absolute top-0 right-0 p-4 opacity-5">
              <Scale className="w-24 h-24 text-blue-600" />
            </div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">ຍອດຄົງເຫຼືອ</span>
              <div className={`p-2 rounded-lg ${netBalance >= 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
                <Scale className="w-4 h-4" />
              </div>
            </div>
            <h3 className={`text-2xl font-bold tracking-tight font-display ${netBalance >= 0 ? 'text-gray-950' : 'text-red-600'}`}>
              {formatCurrency(netBalance)}
            </h3>
            <p className="text-xs text-gray-400 mt-1 font-mono">ລາຍຮັບລົບລາຍຈ່າຍ</p>
          </div>

          {/* Savings Rate Financial Health Score card */}
          <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs relative overflow-hidden" id="kpi-savings">
            <div className="absolute top-0 right-0 p-4 opacity-5">
              <Activity className="w-24 h-24 text-amber-600" />
            </div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">ອັດຕາການອອມ</span>
              <div className="p-2 bg-purple-50 text-purple-600 rounded-lg">
                <Activity className="w-4 h-4" />
              </div>
            </div>
            <h3 className="text-2xl font-bold tracking-tight text-gray-950 font-display">
              {savingsRate.toFixed(1)}%
            </h3>
            <div className={`mt-2.5 text-[10px] font-bold px-2 py-1 rounded-sm border inline-block ${savingsHealth.color}`} id="savings-score-pill">
              {savingsHealth.label}
            </div>
          </div>
        </div>

        {/* Bento Dashboard Layout Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8" id="dashboard-main-grid">
          
          {/* Left Side: Ledger Entries & Budgets (Columns: 5) */}
          <div className="lg:col-span-5 space-y-8" id="dashboard-forms-column">
            
            {/* Record Transaction Panel */}
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs" id="record-transaction-panel">
              <div className="flex items-center gap-2 mb-4 border-b border-gray-100 pb-3">
                <PlusCircle className="w-5 h-5 text-emerald-600" />
                <h2 className="text-md font-bold text-gray-950 font-display">ບັນທຶກທຸລະກຳ</h2>
              </div>

              {/* Form Input Tabs */}
              <div className="flex bg-gray-100/80 p-1 rounded-lg mb-4" id="form-tabs">
                <button
                  type="button"
                  onClick={() => setTxType(TransactionType.EXPENSE)}
                  className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                    txType === TransactionType.EXPENSE ? 'bg-red-500 text-white shadow-sm' : 'text-gray-500 hover:text-gray-900'
                  }`}
                  id="tab-expense-btn"
                >
                  ບັນທຶກລາຍຈ່າຍ
                </button>
                <button
                  type="button"
                  onClick={() => setTxType(TransactionType.INCOME)}
                  className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                    txType === TransactionType.INCOME ? 'bg-emerald-500 text-white shadow-sm' : 'text-gray-500 hover:text-gray-900'
                  }`}
                  id="tab-income-btn"
                >
                  ບັນທຶກລາຍຮັບ
                </button>
              </div>

              <form onSubmit={handleAddTransaction} className="space-y-4" id="transaction-form">
                {/* Amount */}
                <div>
                  <label htmlFor="tx-amount" className="block text-xs font-semibold text-gray-500 mb-1">
                    ຈຳນວນເງິນ (₭)
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 text-sm font-mono font-semibold">
                      ₭
                    </span>
                    <input
                      id="tx-amount"
                      type="text"
                      inputMode="decimal"
                      required
                      placeholder="0"
                      value={amount}
                      onChange={(e) => handleNumberInputChange(e.target.value, setAmount)}
                      className="block w-full pl-7 pr-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 placeholder-gray-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 font-mono"
                    />
                  </div>
                </div>

                {/* Grid Category & Date */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="tx-category" className="block text-xs font-semibold text-gray-500 mb-1">
                      ປະເພດ
                    </label>
                    <select
                      id="tx-category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="block w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white"
                    >
                      {Object.values(CATEGORIES)
                        .filter(cat => cat.type === txType)
                        .map(cat => (
                          <option key={cat.name} value={cat.name}>
                            {cat.laoName}
                          </option>
                        ))
                      }
                    </select>
                  </div>

                  <div>
                    <label htmlFor="tx-date" className="block text-xs font-semibold text-gray-500 mb-1">
                      ວັນທີ
                    </label>
                    <input
                      id="tx-date"
                      type="date"
                      required
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="block w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                    />
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label htmlFor="tx-description" className="block text-xs font-semibold text-gray-500 mb-1">
                    ຄຳອະທິບາຍ / ບັນທຶກ
                  </label>
                  <input
                    id="tx-description"
                    type="text"
                    placeholder={txType === TransactionType.EXPENSE ? 'ຕ.ຢ. ຊື້ເຄື່ອງກິນ' : 'ຕ.ຢ. ຄ່າຈ້າງທີ່ປຶກສາ'}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="block w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 placeholder-gray-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={formSubmitting}
                  className={`w-full py-2.5 px-4 text-xs font-bold text-white rounded-lg transition-colors cursor-pointer disabled:opacity-50 flex justify-center items-center ${
                    txType === TransactionType.EXPENSE ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-600 hover:bg-emerald-700'
                  }`}
                  id="tx-submit-btn"
                >
                  {formSubmitting ? (
                    <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    txType === TransactionType.EXPENSE ? 'ບັນທຶກລາຍຈ່າຍ' : 'ບັນທຶກລາຍຮັບ'
                  )}
                </button>
              </form>
            </div>

            {/* Set Monthly Budget Panel */}
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs" id="set-budget-panel">
              <div className="flex items-center gap-2 mb-4 border-b border-gray-100 pb-3">
                <Sliders className="w-5 h-5 text-purple-600" />
                <h2 className="text-md font-bold text-gray-950 font-display">ຈັດການງົບປະມານ</h2>
              </div>

              <form onSubmit={handleSetBudget} className="space-y-4" id="budget-form">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="budget-category" className="block text-xs font-semibold text-gray-500 mb-1">
                      ປະເພດລາຍຈ່າຍ
                    </label>
                    <select
                      id="budget-category"
                      value={budgetCategory}
                      onChange={(e) => setBudgetCategory(e.target.value)}
                      className="block w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white"
                    >
                      {Object.values(CATEGORIES)
                        .filter(cat => cat.type === TransactionType.EXPENSE)
                        .map(cat => (
                          <option key={cat.name} value={cat.name}>
                            {cat.laoName}
                          </option>
                        ))
                      }
                    </select>
                  </div>

                  <div>
                    <label htmlFor="budget-month" className="block text-xs font-semibold text-gray-500 mb-1">
                      ເດືອນງົບປະມານ
                    </label>
                    <input
                      id="budget-month"
                      type="month"
                      required
                      value={budgetMonth}
                      onChange={(e) => setBudgetMonth(e.target.value)}
                      className="block w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="budget-limit" className="block text-xs font-semibold text-gray-500 mb-1">
                    ກຳນົດວົງເງິນປະຈຳເດືອນ (₭)
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 text-sm font-mono font-semibold">
                      ₭
                    </span>
                    <input
                      id="budget-limit"
                      type="text"
                      inputMode="decimal"
                      required
                      placeholder="ຕ.ຢ. 5,000,000"
                      value={budgetLimit}
                      onChange={(e) => handleNumberInputChange(e.target.value, setBudgetLimit)}
                      className="block w-full pl-7 pr-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 placeholder-gray-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 font-mono"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={budgetSubmitting}
                  className="w-full bg-purple-600 hover:bg-purple-700 py-2.5 px-4 text-xs font-bold text-white rounded-lg transition-colors cursor-pointer disabled:opacity-50 flex justify-center items-center"
                  id="budget-submit-btn"
                >
                  {budgetSubmitting ? (
                    <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    'ກຳນົດວົງເງິນ'
                  )}
                </button>
              </form>

              {/* Dynamic Budget Limits list */}
              {budgetProgress.length > 0 && (
                <div className="mt-6 border-t border-gray-100 pt-4" id="budget-progress-list">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">
                    ຕິດຕາມສຸຂະພາບງົບປະມານ ({getMonthName(selectedMonth)})
                  </h3>
                  <div className="space-y-4">
                    {budgetProgress.map(bp => {
                      const limitColor = bp.percent > 100 ? 'bg-red-500' : bp.percent > 85 ? 'bg-amber-500' : 'bg-purple-600';
                      return (
                        <div key={bp.id} className="p-3 bg-gray-50 rounded-lg border border-gray-100 relative" id={`budget-progress-${bp.id}`}>
                          <div className="flex justify-between items-start mb-1.5">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-bold text-gray-900">{CATEGORIES[bp.category]?.laoName || bp.category}</span>
                              <span className="text-[10px] text-gray-400">ກຳນົດວົງເງິນ</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <span className="text-xs font-mono font-bold text-gray-900">{formatCurrency(bp.spent)}</span>
                              <span className="text-[10px] text-gray-400">/ {formatCurrency(bp.limit)}</span>
                            </div>
                          </div>

                          {/* Progress bar */}
                          <div className="w-full bg-gray-200 h-2 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${limitColor}`}
                              style={{ width: `${Math.min(bp.percent, 100)}%` }}
                            />
                          </div>

                          <div className="flex justify-between items-center mt-2">
                            <span className="text-[10px] font-mono text-gray-400">{bp.percent.toFixed(0)}% ໃຊ້ໄປແລ້ວ</span>
                            <div className="flex items-center gap-2">
                              {bp.exceeded && (
                                <span className="text-[10px] font-semibold text-red-600 bg-red-50 px-1.5 py-0.5 rounded border border-red-100 flex items-center gap-0.5">
                                  <AlertCircle className="w-2.5 h-2.5" /> ເກີນງົບປະມານ
                                </span>
                              )}
                              <button
                                onClick={() => handleDeleteBudget(bp.id)}
                                className="text-gray-400 hover:text-red-500 p-0.5"
                                title="ລຶບງົບປະມານ"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Savings Goals Panel */}
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs animate-in fade-in slide-in-from-bottom-3 duration-500" id="savings-goals-panel">
              <div className="flex items-center gap-2 mb-4 border-b border-gray-100 pb-3">
                <PiggyBank className="w-5 h-5 text-pink-500" />
                <h2 className="text-md font-bold text-gray-950 font-display">ການບັນທຶກເງິນອອມ</h2>
              </div>

              {/* Form to create a new Savings Goal */}
              <form onSubmit={handleCreateSavingsGoal} className="space-y-4 mb-6" id="savings-goal-form">
                <div>
                  <label htmlFor="goal-name" className="block text-xs font-semibold text-gray-500 mb-1">
                    ຊື່ອອມເງິນ
                  </label>
                  <input
                    id="goal-name"
                    type="text"
                    required
                    placeholder="ຕ.ຢ. ອອມຊື້ຄອມພິວເຕີໃໝ່"
                    value={goalName}
                    onChange={(e) => setGoalName(e.target.value)}
                    className="block w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 placeholder-gray-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  />
                </div>

<div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="goal-target" className="block text-xs font-semibold text-gray-500 mb-1">
                      ເປົ້າໝາຍ (₭)
                    </label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 text-sm font-mono font-semibold">
                        ₭
                      </span>
                      <input
                        id="goal-target"
                        type="text"
                        inputMode="decimal"
                        required
                        placeholder="12,000,000"
                        value={goalTargetAmount}
                        onChange={(e) => handleNumberInputChange(e.target.value, setGoalTargetAmount)}
                        className="block w-full pl-7 pr-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 placeholder-gray-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="goal-initial" className="block text-xs font-semibold text-gray-500 mb-1">
                      ເງິນອອມເລີ່ມຕົ້ນ (₭)
                    </label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 text-sm font-mono font-semibold">
                        ₭
                      </span>
                      <input
                        id="goal-initial"
                        type="text"
                        inputMode="decimal"
                        placeholder="0"
                        value={goalCurrentAmount}
                        onChange={(e) => handleNumberInputChange(e.target.value, setGoalCurrentAmount)}
                        className="block w-full pl-7 pr-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 placeholder-gray-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 font-mono"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label htmlFor="goal-date" className="block text-xs font-semibold text-gray-500 mb-1">
                    ວັນທີເປົ້າໝາຍ (ທາງເລືອກ)
                  </label>
                  <input
                    id="goal-date"
                    type="date"
                    value={goalTargetDate}
                    onChange={(e) => setGoalTargetDate(e.target.value)}
                    className="block w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white text-gray-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={goalSubmitting}
                  className="w-full bg-pink-500 hover:bg-pink-600 py-2.5 px-4 text-xs font-bold text-white rounded-lg transition-colors cursor-pointer disabled:opacity-50 flex justify-center items-center"
                  id="savings-submit-btn"
                >
                  {goalSubmitting ? (
                    <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    'ບັນທຶກການອອມເງິນ'
                  )}
                </button>
              </form>

              {/* List of active Savings Goals */}
              {savingsGoals.length > 0 && (
                <div className="mt-6 border-t border-gray-100 pt-4" id="savings-goals-list">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">
                    ຕິດຕາມຄວາມຄືບໜ້າການອອມ
                  </h3>
                  <div className="space-y-4">
                    {savingsGoals.map(goal => {
                      const percent = goal.targetAmount > 0 ? (goal.currentAmount / goal.targetAmount) * 100 : 0;
                      const progressColor = percent >= 100 ? 'bg-emerald-500' : 'bg-pink-500';
                      return (
                        <div key={goal.id} className="p-3.5 bg-gray-50 rounded-xl border border-gray-100 relative" id={`savings-goal-${goal.id}`}>
                          <div className="flex justify-between items-start mb-1.5">
                            <div className="min-w-0">
                              <span className="text-xs font-bold text-gray-900 block truncate">{goal.name}</span>
                              {goal.targetDate && (
                                <span className="text-[9px] text-gray-400 font-mono block mt-0.5">ເປົ້າໝາຍ: {goal.targetDate}</span>
                              )}
                            </div>
                            <div className="flex flex-col items-end flex-shrink-0">
                              <span className="text-xs font-mono font-bold text-gray-900">{formatCurrency(goal.currentAmount)}</span>
                              <span className="text-[10px] text-gray-400">ຈາກ {formatCurrency(goal.targetAmount)}</span>
                            </div>
                          </div>

                          {/* Progress bar */}
                          <div className="w-full bg-gray-200 h-2 rounded-full overflow-hidden mb-2">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${progressColor}`}
                              style={{ width: `${Math.min(percent, 100)}%` }}
                            />
                          </div>

                          <div className="flex justify-between items-center text-[10px]">
                            <span className="font-mono text-gray-400 font-semibold">{percent.toFixed(0)}% ສຳເລັດ</span>
                            
                            <div className="flex items-center gap-2">
                              {/* Quick deposit or withdraw toggler */}
                              <button
                                onClick={() => {
                                  setSelectedGoalId(selectedGoalId === goal.id ? null : goal.id);
                                  setSavingsAmount('');
                                  setSavingsActionType('deposit');
                                }}
                                className="text-pink-600 hover:text-pink-700 font-semibold flex items-center gap-0.5 cursor-pointer bg-pink-50 hover:bg-pink-100/80 px-2 py-0.5 rounded border border-pink-100"
                                title="ຝາກ/ຖອນ ເງິນອອມ"
                              >
                                ຝາກ/ຖອນ
                              </button>
                              
                              <button
                                onClick={() => handleDeleteSavingsGoal(goal.id)}
                                className="text-gray-400 hover:text-red-500 p-0.5 cursor-pointer"
                                title="ລຶບເປົ້າໝາຍ"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>

                          {/* Inline Transaction Form */}
                          {selectedGoalId === goal.id && (
                            <form onSubmit={handleUpdateGoalProgress} className="mt-3.5 p-3 bg-white rounded-lg border border-pink-100 space-y-3 shadow-xs">
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] font-bold text-gray-500">ປະເພດທຸລະກຳເງິນອອມ:</span>
                                <div className="flex bg-gray-100 p-0.5 rounded border border-gray-200 text-[9px]">
                                  <button
                                    type="button"
                                    onClick={() => setSavingsActionType('deposit')}
                                    className={`px-2 py-0.5 font-bold rounded-sm cursor-pointer transition-all ${savingsActionType === 'deposit' ? 'bg-emerald-500 text-white' : 'text-gray-500 hover:text-gray-900'}`}
                                  >
                                    ຝາກເງິນ (+)
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setSavingsActionType('withdraw')}
                                    className={`px-2 py-0.5 font-bold rounded-sm cursor-pointer transition-all ${savingsActionType === 'withdraw' ? 'bg-red-500 text-white' : 'text-gray-500 hover:text-gray-900'}`}
                                  >
                                    ຖອນເງິນ (-)
                                  </button>
                                </div>
                              </div>
                              
                              <div className="flex gap-2">
                                <div className="relative flex-1">
                                  <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center text-gray-400 text-xs font-mono font-semibold">
                                    ₭
                                  </span>
                                  <input
                                    type="number"
                                    step="any"
                                    required
                                    placeholder="ຈຳນວນເງິນ"
                                    value={savingsAmount}
                                    onChange={(e) => setSavingsAmount(e.target.value)}
                                    className="block w-full pl-6 pr-2 py-1.5 border border-gray-300 rounded-md text-xs text-gray-900 focus:outline-hidden focus:ring-1 focus:ring-pink-400 focus:border-pink-400 font-mono bg-white"
                                  />
                                </div>
                                <button
                                  type="submit"
                                  disabled={savingsUpdating}
                                  className="px-3 py-1.5 bg-pink-500 hover:bg-pink-600 text-white rounded-md text-xs font-bold disabled:opacity-50 transition-colors cursor-pointer"
                                >
                                  {savingsUpdating ? '...' : 'ບັນທຶກ'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setSelectedGoalId(null)}
                                  className="px-2.5 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-500 rounded-md text-xs font-semibold transition-colors cursor-pointer"
                                >
                                  ຍົກເລີກ
                                </button>
                              </div>
                            </form>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

          </div>

          {/* Right Side: Visual Reports & Transactions ledger list (Columns: 7) */}
          <div className="lg:col-span-7 space-y-8" id="dashboard-reports-column">
            
            {/* Visual Charts Reports Panel */}
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs" id="visual-reports-panel">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-4 mb-6">
                <div className="flex items-center gap-2">
                  <BarChart2 className="w-5 h-5 text-blue-600" />
                  <h2 className="text-md font-bold text-gray-950 font-display">ແຜນພູມວິເຄາະການເງິນ</h2>
                </div>

                {/* Tab Switcher */}
                <div className="flex bg-gray-100 p-1 rounded-lg self-start sm:self-auto" id="report-view-tabs">
                  <button
                    onClick={() => setActiveReportTab('trend')}
                    className={`flex items-center gap-1.5 py-1 px-3 text-xs font-semibold rounded-md transition-colors ${
                      activeReportTab === 'trend' ? 'bg-white text-blue-600 shadow-xs' : 'text-gray-500 hover:text-gray-900'
                    }`}
                    id="trend-chart-btn"
                  >
                    <BarChart2 className="w-3.5 h-3.5" />
                    <span>ລາຍຮັບ ປຽບທຽບ ລາຍຈ່າຍ</span>
                  </button>
                  <button
                    onClick={() => setActiveReportTab('distribution')}
                    className={`flex items-center gap-1.5 py-1 px-3 text-xs font-semibold rounded-md transition-colors ${
                      activeReportTab === 'distribution' ? 'bg-white text-blue-600 shadow-xs' : 'text-gray-500 hover:text-gray-900'
                    }`}
                    id="distribution-chart-btn"
                  >
                    <PieIcon className="w-3.5 h-3.5" />
                    <span>ແບ່ງຕາມປະເພດລາຍຈ່າຍ</span>
                  </button>
                </div>
              </div>

              {/* Chart stage */}
              <div className="h-72 w-full flex items-center justify-center bg-gray-50/50 rounded-xl border border-gray-100 p-4" id="chart-display-canvas">
                {monthTransactions.length === 0 ? (
                  <div className="text-center p-6" id="empty-reports-banner">
                    <div className="h-10 w-10 bg-gray-100 rounded-full flex items-center justify-center text-gray-400 mx-auto mb-3">
                      <Info className="w-5 h-5" />
                    </div>
                    <p className="text-sm font-semibold text-gray-600">ບໍ່ມີຂໍ້ມູນທຸລະກຳໃນເດືອນ {getMonthName(selectedMonth)}</p>
                    <p className="text-xs text-gray-400 mt-1 max-w-xs mx-auto">
                      ເພີ່ມລາຍຮັບ ຫຼື ລາຍຈ່າຍໃນຟອມດ້ານຊ້າຍ, ຫຼື ຄລິກ "ໂຫລດຂໍ້ມູນບັນທຶກຕົວຢ່າງ" ເພື່ອເບິ່ງແຜນພູມ!
                    </p>
                    {transactions.length === 0 && (
                      <button
                        onClick={handleLoadSampleData}
                        disabled={sampleLoading}
                        className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold bg-white hover:bg-gray-50 text-emerald-600 border border-gray-200 px-3.5 py-2 rounded-lg transition-colors"
                        id="empty-load-sample-btn"
                      >
                        <RefreshCw className={`w-3 h-3 ${sampleLoading ? 'animate-spin' : ''}`} />
                        <span>ເພີ່ມຂໍ້ມູນຕົວຢ່າງ</span>
                      </button>
                    )}
                  </div>
                ) : activeReportTab === 'trend' ? (
                  // Bar Chart comparing multi-month income vs expense
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={trendData.length > 0 ? trendData : [{ month: selectedMonth, Income: totalIncome, Expense: totalExpense }]}
                      margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                      <XAxis
                        dataKey="month"
                        tickFormatter={(v) => {
                          const [_, month] = v.split('-');
                          const laoMonthsShort = [
                            'ມ.ກ.', 'ກ.ພ.', 'ມີ.ນ.', 'ເມ.ສ.', 'ພ.ສ.', 'ມິ.ຖ.',
                            'ກ.ລ.', 'ສ.ຫ.', 'ກ.ຍ.', 'ຕ.ລ.', 'ພ.ຈ.', 'ທ.ວ.'
                          ];
                          return laoMonthsShort[Number(month) - 1] || '';
                        }}
                        tick={{ fill: '#9CA3AF', fontSize: 10, fontFamily: 'monospace' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fill: '#9CA3AF', fontSize: 10, fontFamily: 'monospace' }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(v) => `₭${v}`}
                      />
                      <Tooltip
                        cursor={{ fill: '#F3F4F6' }}
                        contentStyle={{
                          background: '#FFFFFF',
                          border: '1px solid #E5E7EB',
                          borderRadius: '8px',
                          fontSize: '11px',
                          boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.05)'
                        }}
                        formatter={(value: any) => [`₭${Number(value).toLocaleString()}`]}
                      />
                      <Legend iconSize={8} iconType="circle" wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                      <Bar dataKey="Income" fill="#10B981" radius={[4, 4, 0, 0]} barSize={16} name="ລາຍຮັບ" />
                      <Bar dataKey="Expense" fill="#EF4444" radius={[4, 4, 0, 0]} barSize={16} name="ລາຍຈ່າຍ" />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  // Pie Chart splitting expense categories
                  pieData.length === 0 ? (
                    <div className="text-center p-6">
                      <p className="text-sm text-gray-500">ບໍ່ມີຂໍ້ມູນລາຍຈ່າຍໃນເດືອນ {getMonthName(selectedMonth)}</p>
                      <p className="text-xs text-gray-400 mt-1">ລາຍຮັບຈະບໍ່ຖືກນຳມາຄິດໄລ່ໃນການແບ່ງປະເພດລາຍຈ່າຍ</p>
                    </div>
                  ) : (
                    <div className="w-full h-full flex flex-col sm:flex-row items-center justify-around gap-4" id="pie-breakdown-wrapper">
                      <div className="w-1/2 h-full min-h-[160px] relative">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={pieData}
                              cx="50%"
                              cy="50%"
                              innerRadius={60}
                              outerRadius={80}
                              paddingAngle={3}
                              dataKey="value"
                            >
                              {pieData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                              ))}
                            </Pie>
                            <Tooltip
                              formatter={(value: any) => [`₭${Number(value).toLocaleString()}`]}
                              contentStyle={{ background: '#FFF', border: '1px solid #E5E7EB', borderRadius: '8px', fontSize: '11px' }}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                          <span className="text-xs text-gray-400 uppercase tracking-widest font-mono">ລາຍຈ່າຍ</span>
                          <span className="text-lg font-bold text-gray-900 font-display">{formatCurrency(totalExpense)}</span>
                        </div>
                      </div>

                      {/* Pie chart legends list */}
                      <div className="flex-1 max-h-[220px] overflow-y-auto w-full px-2" id="pie-custom-legends">
                        <table className="w-full text-xs">
                          <tbody>
                            {pieData.map((item) => {
                              const share = totalExpense > 0 ? (item.value / totalExpense) * 100 : 0;
                              return (
                                <tr key={item.name} className="border-b border-gray-100/50 last:border-0">
                                  <td className="py-2 flex items-center gap-2 font-semibold text-gray-800">
                                    <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: item.color }} />
                                    <span>{CATEGORIES[item.name]?.laoName || item.name}</span>
                                  </td>
                                  <td className="py-2 text-right font-mono font-bold text-gray-900">{formatCurrency(item.value)}</td>
                                  <td className="py-2 text-right font-mono text-gray-400 pl-2">{share.toFixed(0)}%</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )
                )}
              </div>
            </div>

            {/* Transactions Ledger Log List */}
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs" id="ledger-history-panel">
              
              {/* Header with search/filters */}
              <div className="space-y-4 mb-6">
                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                  <div className="flex items-center gap-2">
                    <Activity className="w-5 h-5 text-emerald-600" />
                    <h2 className="text-md font-bold text-gray-950 font-display">ສະໝຸດບັນທຶກລາຍຮັບ-ລາຍຈ່າຍ</h2>
                  </div>
                  <span className="text-xs text-gray-400 font-mono">
                    {filteredTransactions.length} ຈາກທັງໝົດ {monthTransactions.length} ລາຍການ
                  </span>
                </div>

                {/* Filters Input Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3" id="ledger-filters-bar">
                  {/* Search query */}
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center text-gray-400">
                      <Search className="w-3.5 h-3.5" />
                    </span>
                    <input
                      type="text"
                      placeholder="ຄົ້ນຫາບັນທຶກ..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="block w-full pl-8 pr-2 py-1.5 border border-gray-200 rounded-lg text-xs text-gray-900 focus:outline-hidden focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 bg-gray-50/50"
                      id="search-memo-input"
                    />
                  </div>

                  {/* Filter Type */}
                  <div className="relative">
                    <select
                      value={filterType}
                      onChange={(e) => setFilterType(e.target.value as any)}
                      className="block w-full px-2.5 py-1.5 border border-gray-200 rounded-lg text-xs text-gray-900 focus:outline-hidden focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 bg-white"
                      id="filter-type-select"
                    >
                      <option value="all">ທຸກລາຍການ (ຮັບ ແລະ ຈ່າຍ)</option>
                      <option value="income">ສະເພາະ ລາຍຮັບ (+)</option>
                      <option value="expense">ສະເພາະ ລາຍຈ່າຍ (-)</option>
                    </select>
                  </div>

                  {/* Filter Category */}
                  <div className="relative">
                    <select
                      value={filterCategory}
                      onChange={(e) => setFilterCategory(e.target.value)}
                      className="block w-full px-2.5 py-1.5 border border-gray-200 rounded-lg text-xs text-gray-900 focus:outline-hidden focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 bg-white"
                      id="filter-category-select"
                    >
                      <option value="all">ທຸກປະເພດ</option>
                      {Object.keys(CATEGORIES).map(catName => (
                        <option key={catName} value={catName}>
                          {CATEGORIES[catName]?.laoName || catName}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Transactions List table/ledger */}
              <div className="overflow-x-auto" id="transactions-ledger-table">
                {dataLoading ? (
                  <div className="text-center py-12">
                    <div className="h-6 w-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                    <span className="text-xs text-gray-400 font-mono">ກຳລັງເຊື່ອມຕໍ່ຂໍ້ມູນ Firestore...</span>
                  </div>
                ) : filteredTransactions.length === 0 ? (
                  <div className="text-center py-12 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                    <p className="text-xs text-gray-500 font-mono">ບໍ່ພົບຂໍ້ມູນທຸລະກຳທີ່ກົງກັບເງື່ອນໄຂຄົ້ນຫາ.</p>
                  </div>
                ) : (
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-gray-100 text-[10px] uppercase font-bold text-gray-400 tracking-wider">
                        <th className="py-2.5 font-semibold">ລາຍການທຸລະກຳ</th>
                        <th className="py-2.5 font-semibold text-right">ຈຳນວນເງິນ</th>
                        <th className="py-2.5 font-semibold text-right pl-4">ຈັດການ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {filteredTransactions.map((tx) => {
                        const catColor = CATEGORIES[tx.category]?.color || '#6B7280';
                        const isInc = tx.type === TransactionType.INCOME;
                        return (
                          <tr key={tx.id} className="hover:bg-gray-50/50 group transition-colors" id={`tx-row-${tx.id}`}>
                            <td className="py-3">
                              <div className="flex items-start gap-2.5">
                                <div
                                  className="w-8 h-8 rounded-lg flex items-center justify-center text-white flex-shrink-0 mt-0.5"
                                  style={{ backgroundColor: catColor }}
                                >
                                  <CategoryIcon name={CATEGORIES[tx.category]?.icon || 'CircleEllipsis'} className="w-4 h-4" />
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-xs font-bold text-gray-900 truncate">
                                      {tx.description}
                                    </span>
                                    <span className="text-[10px] text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded font-medium">
                                      {CATEGORIES[tx.category]?.laoName || tx.category}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5 text-[10px] text-gray-400 mt-0.5 font-mono">
                                    <Calendar className="w-2.5 h-2.5" />
                                    <span>{tx.date}</span>
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 text-right">
                              <span className={`text-xs font-mono font-bold ${isInc ? 'text-emerald-600' : 'text-red-600'}`}>
                                {isInc ? '+' : '-'}{formatCurrency(tx.amount)}
                              </span>
                            </td>
                            <td className="py-3 text-right pl-4">
                              <button
                                onClick={() => setDeletingTxId(tx.id)}
                                className="text-gray-400 hover:text-red-600 p-1.5 rounded-lg hover:bg-red-50/80 transition-colors opacity-100 md:opacity-0 md:group-hover:opacity-100 md:focus:opacity-100"
                                id={`tx-delete-${tx.id}`}
                                title="ລຶບລາຍການທຸລະກຳ"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

          </div>

        </div>
      </main>

      {/* Humble, minimalist footer */}
      <footer className="bg-white border-t border-gray-100 py-8 mt-16" id="main-footer">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-xs text-gray-400 font-mono">
            WealthWise Ledger Console • ປົກປ້ອງດ້ວຍລະບົບຄວາມປອດໄພ Firestore • ລະບົບວິເຄາະຂໍ້ມູນຫຼາຍເດືອນ
          </p>
        </div>
      </footer>

      {/* Custom Confirmation Dialog Modal for Deleting Transactions */}
      <AnimatePresence>
        {deletingTxId && (() => {
          const tx = transactions.find(t => t.id === deletingTxId);
          if (!tx) return null;
          const isInc = tx.type === TransactionType.INCOME;
          return (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              {/* Backdrop */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setDeletingTxId(null)}
                className="absolute inset-0 bg-gray-950/40 backdrop-blur-xs"
              />
              
              {/* Modal Card */}
              <motion.div
                initial={{ scale: 0.95, opacity: 0, y: 10 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.95, opacity: 0, y: 10 }}
                transition={{ type: "spring", duration: 0.3 }}
                className="relative bg-white rounded-2xl shadow-xl border border-gray-200 max-w-sm w-full p-6 text-left z-10 overflow-hidden font-sans"
              >
                <div className="flex items-center gap-3 text-red-600 mb-4">
                  <div className="p-2 bg-red-50 rounded-lg">
                    <Trash2 className="w-5 h-5" />
                  </div>
                  <h3 className="text-md font-bold text-gray-950 font-display">ຢືນຢັນການລຶບລາຍການ?</h3>
                </div>

                <div className="space-y-2.5 mb-6 text-sm">
                  <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                    <div className="text-xs text-gray-400 font-medium mb-1">ຄຳອະທິບາຍ / ບັນທຶກ</div>
                    <div className="font-semibold text-gray-950 truncate">{tx.description}</div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                      <div className="text-xs text-gray-400 font-medium mb-0.5">ປະເພດ</div>
                      <div className="text-xs font-bold text-gray-800">
                        {CATEGORIES[tx.category]?.laoName || tx.category}
                      </div>
                    </div>
                    <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                      <div className="text-xs text-gray-400 font-medium mb-0.5">ຈຳນວນເງິນ</div>
                      <div className={`font-mono font-bold ${isInc ? 'text-emerald-600' : 'text-red-600'}`}>
                        {isInc ? '+' : '-'}{formatCurrency(tx.amount)}
                      </div>
                    </div>
                  </div>

                  <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 flex justify-between items-center">
                    <span className="text-xs text-gray-400 font-medium">ວັນທີ</span>
                    <span className="text-xs font-mono font-semibold text-gray-700">{tx.date}</span>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setDeletingTxId(null)}
                    className="px-4 py-2 text-xs font-bold text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    ຍົກເລີກ
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteTransaction(tx.id)}
                    className="px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors shadow-xs"
                  >
                    ຢືນຢັນການລຶບ
                  </button>
                </div>
              </motion.div>
            </div>
          );
        })()}
      </AnimatePresence>
    </div>
  );
}
