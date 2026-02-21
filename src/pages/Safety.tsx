import { Shield, MapPin, Phone, Users, Heart, AlertTriangle, Navigation, Wifi, Plus, Trash2, Pencil, Check, X, Loader2 } from "lucide-react";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";

interface FamilyMember {
  id: string;
  name: string;
  phone: string;
  user_id: string;
}

interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
  user_id: string;
}

const Safety = () => {
  const { user } = useAuth();
  const { toast } = useToast();

  // Family members state
  const [family, setFamily] = useState<FamilyMember[]>([]);
  const [familyLoading, setFamilyLoading] = useState(true);
  const [addingFamily, setAddingFamily] = useState(false);
  const [newFamilyName, setNewFamilyName] = useState("");
  const [newFamilyPhone, setNewFamilyPhone] = useState("");
  const [editingFamilyId, setEditingFamilyId] = useState<string | null>(null);
  const [editFamilyName, setEditFamilyName] = useState("");
  const [editFamilyPhone, setEditFamilyPhone] = useState("");

  // Emergency contacts state
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [contactsLoading, setContactsLoading] = useState(true);
  const [addingContact, setAddingContact] = useState(false);
  const [newContactName, setNewContactName] = useState("");
  const [newContactPhone, setNewContactPhone] = useState("");
  const [editingContactId, setEditingContactId] = useState<string | null>(null);
  const [editContactName, setEditContactName] = useState("");
  const [editContactPhone, setEditContactPhone] = useState("");

  // I Am Safe state
  const [sendingSafe, setSendingSafe] = useState(false);
  const [safeSent, setSafeSent] = useState(false);

  // SOS state
  const [sosPressed, setSosPressed] = useState(false);

  // Load family members
  useEffect(() => {
    if (!user) return;
    supabase.from("family_members").select("*").order("created_at").then(({ data }) => {
      setFamily(data || []);
      setFamilyLoading(false);
    });
  }, [user]);

  // Load emergency contacts
  useEffect(() => {
    if (!user) return;
    supabase.from("emergency_contacts").select("*").order("created_at").then(({ data }) => {
      setContacts(data || []);
      setContactsLoading(false);
    });
  }, [user]);

  // Family CRUD
  const addFamily = async () => {
    if (!newFamilyName.trim() || !newFamilyPhone.trim() || !user) return;
    const { data } = await supabase.from("family_members").insert({ user_id: user.id, name: newFamilyName.trim(), phone: newFamilyPhone.trim() }).select().single();
    if (data) setFamily(prev => [...prev, data]);
    setNewFamilyName(""); setNewFamilyPhone(""); setAddingFamily(false);
  };

  const deleteFamily = async (id: string) => {
    setFamily(prev => prev.filter(f => f.id !== id));
    await supabase.from("family_members").delete().eq("id", id);
  };

  const startEditFamily = (m: FamilyMember) => {
    setEditingFamilyId(m.id); setEditFamilyName(m.name); setEditFamilyPhone(m.phone);
  };

  const saveEditFamily = async (id: string) => {
    if (!editFamilyName.trim() || !editFamilyPhone.trim()) return;
    setFamily(prev => prev.map(f => f.id === id ? { ...f, name: editFamilyName, phone: editFamilyPhone } : f));
    await supabase.from("family_members").update({ name: editFamilyName, phone: editFamilyPhone }).eq("id", id);
    setEditingFamilyId(null);
  };

  // Emergency CRUD
  const addContact = async () => {
    if (!newContactName.trim() || !newContactPhone.trim() || !user) return;
    const { data } = await supabase.from("emergency_contacts").insert({ user_id: user.id, name: newContactName.trim(), phone: newContactPhone.trim() }).select().single();
    if (data) setContacts(prev => [...prev, data]);
    setNewContactName(""); setNewContactPhone(""); setAddingContact(false);
  };

  const deleteContact = async (id: string) => {
    setContacts(prev => prev.filter(c => c.id !== id));
    await supabase.from("emergency_contacts").delete().eq("id", id);
  };

  const startEditContact = (c: EmergencyContact) => {
    setEditingContactId(c.id); setEditContactName(c.name); setEditContactPhone(c.phone);
  };

  const saveEditContact = async (id: string) => {
    if (!editContactName.trim() || !editContactPhone.trim()) return;
    setContacts(prev => prev.map(c => c.id === id ? { ...c, name: editContactName, phone: editContactPhone } : c));
    await supabase.from("emergency_contacts").update({ name: editContactName, phone: editContactPhone }).eq("id", id);
    setEditingContactId(null);
  };

  // I Am Safe
  const sendIAmSafe = async () => {
    if (!user) return;
    setSendingSafe(true);
    try {
      let lat: number | null = null;
      let lng: number | null = null;
      if (navigator.geolocation) {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000 }));
        lat = pos.coords.latitude;
        lng = pos.coords.longitude;
      }
      await supabase.from("safety_messages").insert({ user_id: user.id, latitude: lat, longitude: lng });

      const allContacts = [...family.map(f => f.phone), ...contacts.map(c => c.phone)];
      const locationStr = lat && lng ? `https://maps.google.com/?q=${lat},${lng}` : "Location unavailable";
      const message = `🟢 I AM SAFE\nFrom: ${user.email}\nTime: ${new Date().toLocaleString()}\nLocation: ${locationStr}`;

      // Open SMS with all contacts (mobile only)
      if (allContacts.length > 0) {
        const smsLink = `sms:${allContacts.join(",")}?body=${encodeURIComponent(message)}`;
        window.open(smsLink, "_blank");
      }

      setSafeSent(true);
      toast({ title: "I Am Safe sent! ✅", description: `Message prepared for ${allContacts.length} contacts.` });
      setTimeout(() => setSafeSent(false), 4000);
    } catch (e) {
      toast({ title: "Failed to send", description: "Could not get location.", variant: "destructive" });
    } finally {
      setSendingSafe(false);
    }
  };

  // SOS
  const handleSOS = () => {
    setSosPressed(true);
    const allPhones = [...family.map(f => f.phone), ...contacts.map(c => c.phone)];
    if (allPhones.length > 0) {
      window.open(`tel:${allPhones[0]}`, "_blank");
    } else {
      window.open("tel:100", "_blank");
    }
    setTimeout(() => setSosPressed(false), 3000);
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <div className="gradient-safety px-5 pt-12 pb-8 rounded-b-3xl">
        <h1 className="text-primary-foreground text-xl font-display font-bold">Safety Hub</h1>
        <p className="text-primary-foreground/70 text-xs mt-1">Your family's safety, always first</p>
        <div className="flex items-center justify-center mt-6">
          <button
            onClick={handleSOS}
            className={`w-20 h-20 rounded-full gradient-safety flex items-center justify-center shadow-elevated transition-all duration-200 active:scale-90 ${sosPressed ? "animate-pulse-soft ring-4 ring-destructive/30" : ""}`}
          >
            <div className="flex flex-col items-center gap-0.5">
              <Phone className="w-6 h-6 text-primary-foreground" />
              <span className="text-[10px] font-bold text-primary-foreground">{sosPressed ? "CALLING!" : "SOS"}</span>
            </div>
          </button>
        </div>
        <p className="text-center text-primary-foreground/60 text-[10px] mt-2">Tap to call emergency contacts</p>
      </div>

      {/* I Am Safe Button */}
      <div className="mx-4 -mt-4 relative z-10">
        <button
          onClick={sendIAmSafe}
          disabled={sendingSafe}
          className="w-full bg-emerald rounded-2xl py-3.5 shadow-elevated flex items-center justify-center gap-2 active:scale-98 transition-transform disabled:opacity-70"
        >
          {sendingSafe ? <Loader2 className="w-5 h-5 text-primary-foreground animate-spin" /> : <Heart className="w-5 h-5 text-primary-foreground" />}
          <span className="text-sm font-bold text-primary-foreground">
            {safeSent ? "Sent! ✅" : sendingSafe ? "Sending…" : "I Am Safe ✓"}
          </span>
        </button>
      </div>

      {/* Family Members */}
      <div className="px-4 mt-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-foreground font-sans flex items-center gap-1.5">
            <Users className="w-4 h-4 text-primary" /> Family Members
          </h2>
          <button onClick={() => setAddingFamily(true)} className="w-6 h-6 gradient-primary rounded-full flex items-center justify-center shadow-soft">
            <Plus className="w-3.5 h-3.5 text-primary-foreground" />
          </button>
        </div>

        {addingFamily && (
          <div className="bg-card rounded-2xl shadow-card p-3 mb-2 space-y-2 animate-fade-in">
            <input autoFocus value={newFamilyName} onChange={e => setNewFamilyName(e.target.value)} placeholder="Name" className="w-full bg-muted rounded-xl px-3 py-2 text-sm outline-none" />
            <input value={newFamilyPhone} onChange={e => setNewFamilyPhone(e.target.value)} placeholder="Phone number" type="tel" className="w-full bg-muted rounded-xl px-3 py-2 text-sm outline-none" />
            <div className="flex gap-2">
              <button onClick={addFamily} className="flex-1 bg-emerald rounded-xl py-2 text-xs font-bold text-primary-foreground">Add</button>
              <button onClick={() => setAddingFamily(false)} className="px-3 bg-muted rounded-xl py-2 text-xs font-bold text-muted-foreground">Cancel</button>
            </div>
          </div>
        )}

        {familyLoading ? (
          <div className="flex justify-center py-4"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>
        ) : family.length === 0 ? (
          <div className="bg-card rounded-2xl shadow-card p-4 text-center">
            <p className="text-xs text-muted-foreground">No family members added. Tap + to add.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {family.map(member => (
              <div key={member.id} className="flex items-center gap-3 p-3 rounded-2xl bg-card shadow-card">
                {editingFamilyId === member.id ? (
                  <div className="flex-1 space-y-1.5">
                    <input value={editFamilyName} onChange={e => setEditFamilyName(e.target.value)} className="w-full bg-muted rounded-lg px-2 py-1.5 text-sm outline-none" />
                    <input value={editFamilyPhone} onChange={e => setEditFamilyPhone(e.target.value)} className="w-full bg-muted rounded-lg px-2 py-1.5 text-sm outline-none" />
                    <div className="flex gap-1.5">
                      <button onClick={() => saveEditFamily(member.id)} className="w-7 h-7 bg-emerald-light rounded-lg flex items-center justify-center"><Check className="w-3.5 h-3.5 text-emerald" /></button>
                      <button onClick={() => setEditingFamilyId(null)} className="w-7 h-7 bg-rose-light rounded-lg flex items-center justify-center"><X className="w-3.5 h-3.5 text-rose" /></button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="w-10 h-10 rounded-full bg-sky-light flex items-center justify-center text-lg">👤</div>
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-foreground">{member.name}</p>
                      <p className="text-[10px] text-muted-foreground">{member.phone}</p>
                    </div>
                    <button onClick={() => startEditFamily(member)} className="w-7 h-7 rounded-lg flex items-center justify-center"><Pencil className="w-3.5 h-3.5 text-muted-foreground" /></button>
                    <button onClick={() => deleteFamily(member.id)} className="w-7 h-7 rounded-lg flex items-center justify-center"><Trash2 className="w-3.5 h-3.5 text-rose" /></button>
                    <a href={`tel:${member.phone}`}><Phone className="w-4 h-4 text-primary" /></a>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Emergency Contacts */}
      <div className="px-4 mt-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-foreground font-sans flex items-center gap-1.5">
            <Phone className="w-4 h-4 text-rose" /> Emergency Contacts
          </h2>
          <button onClick={() => setAddingContact(true)} className="w-6 h-6 gradient-safety rounded-full flex items-center justify-center shadow-soft">
            <Plus className="w-3.5 h-3.5 text-primary-foreground" />
          </button>
        </div>

        {addingContact && (
          <div className="bg-card rounded-2xl shadow-card p-3 mb-2 space-y-2 animate-fade-in">
            <input autoFocus value={newContactName} onChange={e => setNewContactName(e.target.value)} placeholder="Contact name" className="w-full bg-muted rounded-xl px-3 py-2 text-sm outline-none" />
            <input value={newContactPhone} onChange={e => setNewContactPhone(e.target.value)} placeholder="Phone number" type="tel" className="w-full bg-muted rounded-xl px-3 py-2 text-sm outline-none" />
            <div className="flex gap-2">
              <button onClick={addContact} className="flex-1 bg-rose rounded-xl py-2 text-xs font-bold text-primary-foreground">Add</button>
              <button onClick={() => setAddingContact(false)} className="px-3 bg-muted rounded-xl py-2 text-xs font-bold text-muted-foreground">Cancel</button>
            </div>
          </div>
        )}

        {contactsLoading ? (
          <div className="flex justify-center py-4"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>
        ) : contacts.length === 0 ? (
          <div className="bg-card rounded-2xl shadow-card p-4 text-center">
            <p className="text-xs text-muted-foreground">No emergency contacts. Tap + to add.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {contacts.map(contact => (
              <div key={contact.id} className="p-3 rounded-2xl bg-card shadow-card">
                {editingContactId === contact.id ? (
                  <div className="space-y-1.5">
                    <input value={editContactName} onChange={e => setEditContactName(e.target.value)} className="w-full bg-muted rounded-lg px-2 py-1.5 text-xs outline-none" />
                    <input value={editContactPhone} onChange={e => setEditContactPhone(e.target.value)} className="w-full bg-muted rounded-lg px-2 py-1.5 text-xs outline-none" />
                    <div className="flex gap-1.5">
                      <button onClick={() => saveEditContact(contact.id)} className="w-6 h-6 bg-emerald-light rounded-lg flex items-center justify-center"><Check className="w-3 h-3 text-emerald" /></button>
                      <button onClick={() => setEditingContactId(null)} className="w-6 h-6 bg-rose-light rounded-lg flex items-center justify-center"><X className="w-3 h-3 text-rose" /></button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-2">
                    <div className="w-10 h-10 rounded-xl bg-rose-light flex items-center justify-center flex-shrink-0">
                      <Shield className="w-5 h-5 text-rose" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-foreground truncate">{contact.name}</p>
                      <a href={`tel:${contact.phone}`} className="text-sm font-bold text-rose">{contact.phone}</a>
                      <div className="flex gap-1 mt-1">
                        <button onClick={() => startEditContact(contact)} className="w-5 h-5 rounded flex items-center justify-center"><Pencil className="w-3 h-3 text-muted-foreground" /></button>
                        <button onClick={() => deleteContact(contact.id)} className="w-5 h-5 rounded flex items-center justify-center"><Trash2 className="w-3 h-3 text-rose" /></button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Safety Features */}
      <div className="px-4 mt-5">
        <h2 className="text-sm font-bold text-foreground font-sans mb-3">Safety Features</h2>
        <div className="grid grid-cols-2 gap-2">
          <button className="p-4 rounded-2xl bg-card shadow-card flex flex-col items-center gap-2">
            <Navigation className="w-6 h-6 text-primary" />
            <span className="text-xs font-semibold text-foreground">Share Location</span>
          </button>
          <button className="p-4 rounded-2xl bg-card shadow-card flex flex-col items-center gap-2">
            <Wifi className="w-6 h-6 text-violet" />
            <span className="text-xs font-semibold text-foreground">Offline Mode</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default Safety;
