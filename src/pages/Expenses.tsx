import { useState, useEffect } from "react";
import { Wallet, Plus, TrendingUp, Utensils, Hotel, Car, ShoppingBag, Ticket, Loader2, Trash2, X, HelpCircle } from "lucide-react";
import { LucideIcon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

interface Expense {
  id: string;
  category: string;
  description: string;
  amount: number;
  date: string;
  created_at: string;
}

const CATEGORIES = [
  { label: "Food", icon: Utensils, colorClass: "text-amber", bgClass: "bg-amber-light" },
  { label: "Stay", icon: Hotel, colorClass: "text-saffron", bgClass: "bg-saffron-light" },
  { label: "Transport", icon: Car, colorClass: "text-sky", bgClass: "bg-sky-light" },
  { label: "Shopping", icon: ShoppingBag, colorClass: "text-violet", bgClass: "bg-violet-light" },
  { label: "Tickets", icon: Ticket, colorClass: "text-emerald", bgClass: "bg-emerald-light" },
  { label: "Other", icon: HelpCircle, colorClass: "text-muted-foreground", bgClass: "bg-secondary" },
];

const getCategoryMeta = (cat: string) =>
  CATEGORIES.find((c) => c.label === cat) || CATEGORIES[CATEGORIES.length - 1];

const BUDGET_KEY = "yatra_budget";

const Expenses = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [budget, setBudget] = useState(() => Number(localStorage.getItem(BUDGET_KEY) || "10000"));
  const [editBudget, setEditBudget] = useState(false);
  const [budgetInput, setBudgetInput] = useState(String(budget));

  // Form state
  const [category, setCategory] = useState("Food");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [saving, setSaving] = useState(false);

  const fetchExpenses = async () => {
    const { data } = await supabase
      .from("expenses")
      .select("*")
      .order("date", { ascending: false });
    setExpenses(data || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchExpenses();
  }, []);

  const spent = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
  const percentage = Math.min(100, Math.round((spent / budget) * 100));

  const categoryTotals = CATEGORIES.map((cat) => ({
    ...cat,
    total: expenses.filter((e) => e.category === cat.label).reduce((s, e) => s + Number(e.amount), 0),
  })).filter((c) => c.total > 0);

  const saveExpense = async () => {
    if (!description.trim() || !amount || !user) {
      toast({ title: "Fill all fields", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const { data, error } = await supabase
        .from("expenses")
        .insert({
          user_id: user.id,
          category,
          description,
          amount: Number(amount),
          date,
        })
        .select()
        .single();
      if (error) throw error;
      setExpenses((prev) => [data, ...prev]);
      setDescription(""); setAmount(""); setCategory("Food"); setDate(format(new Date(), "yyyy-MM-dd"));
      setShowForm(false);
      toast({ title: "Expense added! 💰" });
    } catch (e: any) {
      toast({ title: "Failed to add", description: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const deleteExpense = async (id: string) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    await supabase.from("expenses").delete().eq("id", id);
  };

  const saveBudget = () => {
    const n = Number(budgetInput);
    if (n > 0) { setBudget(n); localStorage.setItem(BUDGET_KEY, String(n)); }
    setEditBudget(false);
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <div className="gradient-saffron px-5 pt-12 pb-8 rounded-b-3xl">
        <h1 className="text-primary-foreground text-xl font-display font-bold">Expenses</h1>
        <p className="text-primary-foreground/70 text-xs mt-1">Track every rupee spent</p>

        {/* Budget Overview */}
        <div className="mt-5 bg-primary-foreground/20 rounded-2xl p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-primary-foreground/70">Trip Budget</span>
            <div className="flex items-center gap-1">
              {editBudget ? (
                <div className="flex items-center gap-1">
                  <span className="text-xs text-primary-foreground">₹</span>
                  <input
                    autoFocus
                    value={budgetInput}
                    onChange={(e) => setBudgetInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && saveBudget()}
                    className="w-20 bg-primary-foreground/20 rounded px-1.5 py-0.5 text-xs text-primary-foreground outline-none"
                  />
                  <button onClick={saveBudget} className="text-xs text-primary-foreground font-bold">Set</button>
                </div>
              ) : (
                <button onClick={() => setEditBudget(true)} className="text-xs font-bold text-primary-foreground">
                  ₹{spent.toLocaleString()} / ₹{budget.toLocaleString()} ✎
                </button>
              )}
            </div>
          </div>
          <div className="w-full h-2.5 bg-primary-foreground/20 rounded-full overflow-hidden">
            <div
              className="h-full bg-primary-foreground rounded-full transition-all duration-500"
              style={{ width: `${percentage}%` }}
            />
          </div>
          <p className="text-[10px] text-primary-foreground/60 mt-1.5">
            ₹{(budget - spent).toLocaleString()} remaining
          </p>
        </div>
      </div>

      {/* Add Expense Button */}
      <div className="px-4 -mt-4 relative z-10">
        <button
          onClick={() => setShowForm(!showForm)}
          className="w-full bg-card rounded-2xl shadow-elevated py-3.5 flex items-center justify-center gap-2 active:scale-95 transition-transform"
        >
          <Plus className="w-5 h-5 text-primary" />
          <span className="text-sm font-bold text-primary">Add Expense</span>
        </button>
      </div>

      {/* Add Expense Form */}
      {showForm && (
        <div className="px-4 mt-3 animate-fade-in">
          <div className="bg-card rounded-2xl shadow-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-foreground">New Expense</h3>
              <button onClick={() => setShowForm(false)}><X className="w-4 h-4 text-muted-foreground" /></button>
            </div>

            {/* Category Selector */}
            <div className="grid grid-cols-3 gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.label}
                  onClick={() => setCategory(cat.label)}
                  className={`flex items-center gap-1.5 rounded-xl px-2 py-2 text-xs font-semibold transition-all ${
                    category === cat.label ? `${cat.bgClass} ${cat.colorClass}` : "bg-secondary text-muted-foreground"
                  }`}
                >
                  <cat.icon className="w-3.5 h-3.5" /> {cat.label}
                </button>
              ))}
            </div>

            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Description"
              className="w-full bg-secondary rounded-xl px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground border border-border outline-none focus:ring-2 focus:ring-primary/30"
            />

            <div className="flex gap-2">
              <div className="flex-1 flex items-center gap-1.5 bg-secondary rounded-xl px-3 py-2.5 border border-border">
                <span className="text-sm font-bold text-foreground">₹</span>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Amount"
                  className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
                />
              </div>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="flex-1 bg-secondary rounded-xl px-3 py-2.5 text-sm text-foreground border border-border outline-none"
              />
            </div>

            <button
              onClick={saveExpense}
              disabled={saving}
              className="w-full gradient-saffron text-primary-foreground rounded-xl py-3 text-sm font-bold flex items-center justify-center gap-2 active:scale-95 transition-transform"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              {saving ? "Saving…" : "Add Expense"}
            </button>
          </div>
        </div>
      )}

      {/* Category Breakdown */}
      {categoryTotals.length > 0 && (
        <div className="px-4 mt-5">
          <h2 className="text-sm font-bold text-foreground font-sans mb-3 flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-saffron" /> By Category
          </h2>
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
            {categoryTotals.map(({ label, icon: Icon, colorClass, bgClass, total }) => (
              <div key={label} className="flex-shrink-0 bg-card rounded-2xl shadow-card p-3 w-24 flex flex-col items-center gap-1.5">
                <div className={`w-10 h-10 rounded-xl ${bgClass} flex items-center justify-center`}>
                  <Icon className={`w-5 h-5 ${colorClass}`} />
                </div>
                <span className="text-[10px] font-semibold text-foreground">{label}</span>
                <span className={`text-xs font-bold ${colorClass}`}>₹{total.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Expense List */}
      <div className="px-4 mt-4">
        <h2 className="text-sm font-bold text-foreground font-sans mb-3 flex items-center gap-1.5">
          <Wallet className="w-4 h-4 text-primary" /> All Expenses
        </h2>
        {loading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="w-5 h-5 animate-spin text-primary" />
          </div>
        ) : expenses.length === 0 ? (
          <div className="bg-card rounded-2xl shadow-card p-6 text-center">
            <Wallet className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
            <p className="text-xs text-muted-foreground">No expenses yet. Add your first one!</p>
          </div>
        ) : (
          <div className="space-y-2">
            {expenses.map((expense) => {
              const meta = getCategoryMeta(expense.category);
              const Icon = meta.icon;
              return (
                <div key={expense.id} className="flex items-center gap-3 p-3 rounded-2xl bg-card shadow-card animate-fade-in">
                  <div className={`w-10 h-10 rounded-xl ${meta.bgClass} flex items-center justify-center flex-shrink-0`}>
                    <Icon className={`w-5 h-5 ${meta.colorClass}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">{expense.description}</p>
                    <p className="text-[10px] text-muted-foreground">{expense.category} • {format(new Date(expense.date), "dd MMM")}</p>
                  </div>
                  <span className="text-sm font-bold text-foreground">₹{Number(expense.amount).toLocaleString()}</span>
                  <button onClick={() => deleteExpense(expense.id)} className="text-muted-foreground hover:text-destructive transition-colors">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Expenses;
