import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Eye, EyeOff, Loader2, Compass } from "lucide-react";

const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      toast({ title: "Required", description: "Please enter email and password.", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          // If login fails, try signup (new user)
          if (error.message.includes("Invalid login credentials")) {
            const { error: signUpError } = await supabase.auth.signUp({ email, password });
            if (signUpError) throw signUpError;
            toast({ title: "Welcome to Yatra Saathi! 🙏", description: "Account created. You're now logged in." });
          } else {
            throw error;
          }
        } else {
          toast({ title: "Welcome back! 🙏", description: "Logged in successfully." });
        }
      } else {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        toast({ title: "Account created! 🙏", description: "Welcome to Yatra Saathi." });
      }
    } catch (e: any) {
      toast({ title: "Error", description: e.message || "Something went wrong.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-6">
      {/* Logo */}
      <div className="flex flex-col items-center mb-10">
        <div className="w-16 h-16 gradient-primary rounded-2xl flex items-center justify-center shadow-soft mb-4">
          <Compass className="w-8 h-8 text-primary-foreground" />
        </div>
        <h1 className="text-2xl font-display font-bold text-foreground">Yatra Saathi</h1>
        <p className="text-sm text-muted-foreground mt-1">Your smart travel companion</p>
      </div>

      {/* Card */}
      <div className="w-full max-w-sm bg-card rounded-3xl shadow-elevated p-6">
        <h2 className="text-lg font-bold font-display text-foreground mb-1">
          {isLogin ? "Welcome back" : "Create account"}
        </h2>
        <p className="text-xs text-muted-foreground mb-6">
          {isLogin ? "Sign in to continue your journey" : "Start your travel journey today"}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-foreground mb-1.5 block">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full bg-secondary rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground border border-border focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-foreground mb-1.5 block">Password</label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Your password"
                className="w-full bg-secondary rounded-xl px-4 py-3 pr-11 text-sm text-foreground placeholder:text-muted-foreground border border-border focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full gradient-primary text-primary-foreground rounded-xl py-3.5 text-sm font-bold flex items-center justify-center gap-2 shadow-soft active:scale-95 transition-transform disabled:opacity-70"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            {loading ? "Please wait…" : isLogin ? "Sign In" : "Create Account"}
          </button>
        </form>

        <div className="mt-5 text-center">
          <button
            onClick={() => setIsLogin(!isLogin)}
            className="text-xs text-muted-foreground"
          >
            {isLogin ? "New here? " : "Already have an account? "}
            <span className="text-primary font-bold">{isLogin ? "Create account" : "Sign in"}</span>
          </button>
        </div>
      </div>

      <p className="text-[10px] text-muted-foreground mt-6 text-center">
        By continuing you agree to our Terms of Service
      </p>
    </div>
  );
};

export default Auth;
