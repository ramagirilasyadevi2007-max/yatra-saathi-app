import { useState, useEffect, useRef } from "react";
import { BookOpen, Camera, Mic, MapPin, Smile, Plus, Image, Loader2, Trash2, X, Calendar, ChevronDown } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

interface DiaryEntry {
  id: string;
  date: string;
  title: string;
  text: string | null;
  mood: string;
  location: string | null;
  photo_urls: string[];
  created_at: string;
}

const moods = ["😊", "🙏", "😍", "😌", "🤩", "😢"];

const Diary = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [entries, setEntries] = useState<DiaryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form state
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [location, setLocation] = useState("");
  const [mood, setMood] = useState("😊");
  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [photos, setPhotos] = useState<File[]>([]);
  const [photoPreviewUrls, setPhotoPreviewUrls] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const fetchEntries = async () => {
    const { data } = await supabase
      .from("diary_entries")
      .select("*")
      .order("date", { ascending: false });
    setEntries(data || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchEntries();
  }, []);

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setPhotos((prev) => [...prev, ...files]);
    const urls = files.map((f) => URL.createObjectURL(f));
    setPhotoPreviewUrls((prev) => [...prev, ...urls]);
  };

  const resetForm = () => {
    setTitle(""); setText(""); setLocation(""); setMood("😊");
    setDate(format(new Date(), "yyyy-MM-dd")); setPhotos([]); setPhotoPreviewUrls([]);
  };

  const saveEntry = async () => {
    if (!title.trim() || !user) {
      toast({ title: "Title required", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      // Upload photos
      const uploadedUrls: string[] = [];
      for (const photo of photos) {
        const ext = photo.name.split(".").pop();
        const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from("diary-photos")
          .upload(path, photo);
        if (!uploadError) {
          const { data: urlData } = supabase.storage.from("diary-photos").getPublicUrl(path);
          uploadedUrls.push(urlData.publicUrl);
        }
      }

      const { data, error } = await supabase
        .from("diary_entries")
        .insert({
          user_id: user.id,
          title,
          text,
          location,
          mood,
          date,
          photo_urls: uploadedUrls,
        })
        .select()
        .single();

      if (error) throw error;
      setEntries((prev) => [data, ...prev]);
      resetForm();
      setShowForm(false);
      toast({ title: "Memory saved! 📖", description: "Your diary entry has been added." });
    } catch (e: any) {
      toast({ title: "Failed to save", description: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const deleteEntry = async (id: string) => {
    setEntries((prev) => prev.filter((e) => e.id !== id));
    await supabase.from("diary_entries").delete().eq("id", id);
    toast({ title: "Entry deleted" });
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <div className="px-5 pt-12 pb-4">
        <h1 className="text-xl font-display font-bold text-foreground">Travel Diary</h1>
        <p className="text-xs text-muted-foreground mt-1">Your memories, beautifully preserved</p>
      </div>

      {/* Quick Add */}
      <div className="px-4 mb-4">
        <div className="flex gap-2">
          <button
            onClick={() => setShowForm(true)}
            className="flex-1 gradient-primary rounded-2xl py-3 flex items-center justify-center gap-2 shadow-soft active:scale-95 transition-transform"
          >
            <Plus className="w-4 h-4 text-primary-foreground" />
            <span className="text-xs font-bold text-primary-foreground">New Entry</span>
          </button>
          <button
            onClick={() => { setShowForm(true); setTimeout(() => fileInputRef.current?.click(), 300); }}
            className="w-12 h-12 rounded-2xl bg-saffron-light flex items-center justify-center shadow-card active:scale-95 transition-transform"
          >
            <Camera className="w-5 h-5 text-saffron" />
          </button>
          <button className="w-12 h-12 rounded-2xl bg-rose-light flex items-center justify-center shadow-card active:scale-95 transition-transform">
            <Mic className="w-5 h-5 text-rose" />
          </button>
        </div>
      </div>

      {/* New Entry Form */}
      {showForm && (
        <div className="px-4 mb-5 animate-fade-in">
          <div className="bg-card rounded-2xl shadow-elevated p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-foreground">New Memory</h3>
              <button onClick={() => { setShowForm(false); resetForm(); }}>
                <X className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>

            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Entry title *"
              className="w-full bg-secondary rounded-xl px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground border border-border outline-none focus:ring-2 focus:ring-primary/30"
            />

            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Write about your experience..."
              rows={4}
              className="w-full bg-secondary rounded-xl px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground border border-border outline-none focus:ring-2 focus:ring-primary/30 resize-none"
            />

            <div className="flex gap-2">
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Location"
                className="flex-1 bg-secondary rounded-xl px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground border border-border outline-none"
              />
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="flex-1 bg-secondary rounded-xl px-3 py-2.5 text-sm text-foreground border border-border outline-none"
              />
            </div>

            {/* Mood */}
            <div>
              <p className="text-xs font-semibold text-foreground mb-1.5">Mood</p>
              <div className="flex gap-2">
                {moods.map((m) => (
                  <button
                    key={m}
                    onClick={() => setMood(m)}
                    className={`w-9 h-9 rounded-xl flex items-center justify-center text-lg transition-transform ${mood === m ? "bg-primary/10 scale-110" : "bg-secondary"}`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {/* Photos */}
            <div>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-2 text-xs text-primary font-semibold"
              >
                <Camera className="w-4 h-4" /> Add Photos
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={handlePhotoSelect}
              />
              {photoPreviewUrls.length > 0 && (
                <div className="flex gap-1.5 mt-2 overflow-x-auto pb-1">
                  {photoPreviewUrls.map((url, i) => (
                    <img key={i} src={url} alt="" className="w-16 h-16 rounded-xl object-cover flex-shrink-0" />
                  ))}
                </div>
              )}
            </div>

            <button
              onClick={saveEntry}
              disabled={saving}
              className="w-full gradient-primary text-primary-foreground rounded-xl py-3 text-sm font-bold flex items-center justify-center gap-2 active:scale-95 transition-transform"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              {saving ? "Saving…" : "Save Memory"}
            </button>
          </div>
        </div>
      )}

      {/* Mood Bar */}
      <div className="px-4 mb-4">
        <div className="bg-card rounded-2xl shadow-card p-3">
          <p className="text-xs font-bold text-foreground mb-2 flex items-center gap-1.5">
            <Smile className="w-4 h-4 text-saffron" /> How are you feeling?
          </p>
          <div className="flex gap-3 justify-center">
            {moods.map((m) => (
              <button key={m} className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center text-lg hover:scale-110 transition-transform active:scale-95">
                {m}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Diary Entries */}
      <div className="px-4">
        <h2 className="text-sm font-bold text-foreground font-sans mb-3 flex items-center gap-1.5">
          <BookOpen className="w-4 h-4 text-primary" /> My Memories
        </h2>

        {loading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : entries.length === 0 ? (
          <div className="text-center py-10 bg-card rounded-2xl shadow-card">
            <BookOpen className="w-10 h-10 text-muted-foreground mx-auto mb-2" />
            <p className="text-sm font-semibold text-foreground">No entries yet</p>
            <p className="text-xs text-muted-foreground mt-1">Tap "New Entry" to record your first memory</p>
          </div>
        ) : (
          <div className="space-y-4">
            {entries.map((entry) => (
              <div key={entry.id} className="bg-card rounded-2xl shadow-card overflow-hidden animate-fade-in">
                {entry.photo_urls.length > 0 && (
                  <div className="flex gap-0.5 h-36">
                    {entry.photo_urls.slice(0, 3).map((photo, i) => (
                      <img key={i} src={photo} alt="" className="flex-1 object-cover min-w-0" />
                    ))}
                  </div>
                )}
                <div className="p-4">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] text-muted-foreground">{format(new Date(entry.date), "dd MMM yyyy")}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{entry.mood}</span>
                      <button onClick={() => deleteEntry(entry.id)} className="text-muted-foreground hover:text-destructive transition-colors">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <h3 className="text-sm font-bold text-foreground">{entry.title}</h3>
                  <button
                    onClick={() => setExpandedId(expandedId === entry.id ? null : entry.id)}
                    className="w-full text-left"
                  >
                    <p className={`text-xs text-muted-foreground mt-1 ${expandedId === entry.id ? "" : "line-clamp-2"}`}>
                      {entry.text}
                    </p>
                    {entry.text && entry.text.length > 100 && (
                      <span className="text-[10px] text-primary font-semibold flex items-center gap-0.5 mt-0.5">
                        {expandedId === entry.id ? "Show less" : "Read more"}
                        <ChevronDown className={`w-3 h-3 transition-transform ${expandedId === entry.id ? "rotate-180" : ""}`} />
                      </span>
                    )}
                  </button>
                  {entry.location && (
                    <div className="flex items-center gap-1 mt-2">
                      <MapPin className="w-3 h-3 text-primary" />
                      <span className="text-[10px] text-primary font-semibold">{entry.location}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Memories Map Link */}
      <div className="mx-4 mt-5 bg-violet-light rounded-2xl p-4 flex items-center gap-3">
        <Image className="w-8 h-8 text-violet" />
        <div>
          <p className="text-sm font-bold text-foreground">My Memories Map</p>
          <p className="text-[10px] text-muted-foreground">See all the places you've visited on a map</p>
        </div>
      </div>
    </div>
  );
};

export default Diary;
