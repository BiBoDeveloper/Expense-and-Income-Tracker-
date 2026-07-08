export enum TransactionType {
  INCOME = 'income',
  EXPENSE = 'expense'
}

export interface Transaction {
  id: string;
  userId: string;
  amount: number;
  type: TransactionType;
  category: string;
  date: string; // YYYY-MM-DD
  description: string;
  createdAt: string; // ISO format
  updatedAt: string; // ISO format
}

export interface Budget {
  id: string;
  userId: string;
  category: string;
  limit: number;
  month: string; // YYYY-MM
  createdAt: string;
  updatedAt: string;
}

export interface CategoryInfo {
  name: string;
  laoName: string;
  color: string;
  icon: string;
  type: TransactionType;
}

export const CATEGORIES: Record<string, CategoryInfo> = {
  // Income categories
  Salary: { name: 'Salary', laoName: 'ເງິນເດືອນ', color: '#10B981', icon: 'Briefcase', type: TransactionType.INCOME },
  Business: { name: 'Business', laoName: 'ທຸລະກິດ', color: '#059669', icon: 'Store', type: TransactionType.INCOME },
  Freelance: { name: 'Freelance', laoName: 'ວຽກອິດສະຫຼະ', color: '#3B82F6', icon: 'Laptop', type: TransactionType.INCOME },
  Investment: { name: 'Investment', laoName: 'ການລົງທຶນ', color: '#8B5CF6', icon: 'TrendingUp', type: TransactionType.INCOME },
  Gift: { name: 'Gift', laoName: 'ຂອງຂວັນ', color: '#EC4899', icon: 'Gift', type: TransactionType.INCOME },
  'Other Income': { name: 'Other Income', laoName: 'ລາຍຮັບອື່ນໆ', color: '#6B7280', icon: 'Coins', type: TransactionType.INCOME },

  // Expense categories
  Food: { name: 'Food', laoName: 'ອາຫານ', color: '#EF4444', icon: 'Utensils', type: TransactionType.EXPENSE },
  Rent: { name: 'Rent', laoName: 'ຄ່າເຊົ່າ', color: '#F97316', icon: 'Home', type: TransactionType.EXPENSE },
  Utilities: { name: 'Utilities', laoName: 'ຄ່ານ້ຳ-ຄ່າໄຟ', color: '#F59E0B', icon: 'Zap', type: TransactionType.EXPENSE },
  Transport: { name: 'Transport', laoName: 'ການເດີນທາງ', color: '#06B6D4', icon: 'Car', type: TransactionType.EXPENSE },
  Entertainment: { name: 'Entertainment', laoName: 'ຄວາມບັນເທີງ', color: '#D946EF', icon: 'Clapperboard', type: TransactionType.EXPENSE },
  Shopping: { name: 'Shopping', laoName: 'ຊື້ເຄື່ອງ', color: '#EC4899', icon: 'ShoppingBag', type: TransactionType.EXPENSE },
  Healthcare: { name: 'Healthcare', laoName: 'ສຸຂະພາບ', color: '#14B8A6', icon: 'HeartPulse', type: TransactionType.EXPENSE },
  Education: { name: 'Education', laoName: 'ການສຶກສາ', color: '#6366F1', icon: 'GraduationCap', type: TransactionType.EXPENSE },
  Travel: { name: 'Travel', laoName: 'ທ່ອງທ່ຽວ', color: '#84CC16', icon: 'Plane', type: TransactionType.EXPENSE },
  'Other Expense': { name: 'Other Expense', laoName: 'ລາຍຈ່າຍອື່ນໆ', color: '#6B7280', icon: 'CircleEllipsis', type: TransactionType.EXPENSE }
};

export interface SavingsGoal {
  id: string;
  userId: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string; // YYYY-MM-DD (can be empty string if no date)
  createdAt: string;
  updatedAt: string;
}
