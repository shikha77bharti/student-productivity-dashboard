import React, { useState, useEffect } from 'react';
import { User, Phone, Briefcase, FileText, CheckCircle2 } from 'lucide-react';

const API_URL = 'http://localhost:5000/api';

const Profile = ({ token, logout }) => {
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ name: '', title: '', phone: '', bio: '' });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch(`${API_URL}/profile`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
    .then(res => res.json())
    .then(data => {
      setProfile(data);
      setForm({
        name: data.name || '',
        title: data.title || '',
        phone: data.phone || '',
        bio: data.bio || ''
      });
    });
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const res = await fetch(`${API_URL}/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify(form)
    });
    if (res.ok) {
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    }
  };

  if (!profile) return <div>Loading profile...</div>;

  return (
    <div className="max-w-3xl mx-auto bg-white p-6 md:p-10 rounded-[30px] md:rounded-[40px] shadow-sm border border-gray-100 animate-in fade-in zoom-in duration-300">
      <h2 className="text-3xl font-black mb-8 flex items-center gap-3"><User className="text-indigo-600" size={32} /> Your Profile</h2>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest flex items-center gap-2 mb-2"><User size={14}/> Name</label>
            <input type="text" value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="w-full p-4 bg-gray-50 border-2 border-transparent rounded-[20px] focus:border-indigo-500 outline-none font-bold text-gray-700" required />
          </div>
          <div>
            <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest flex items-center gap-2 mb-2"><Briefcase size={14}/> Title / Role</label>
            <input type="text" value={form.title} onChange={e => setForm({...form, title: e.target.value})} placeholder="e.g. Senior Developer" className="w-full p-4 bg-gray-50 border-2 border-transparent rounded-[20px] focus:border-indigo-500 outline-none font-bold text-gray-700" />
          </div>
        </div>

        <div>
          <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest flex items-center gap-2 mb-2"><Phone size={14}/> Phone Number</label>
          <input type="text" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} placeholder="+1 (555) 000-0000" className="w-full p-4 bg-gray-50 border-2 border-transparent rounded-[20px] focus:border-indigo-500 outline-none font-bold text-gray-700" />
        </div>

        <div>
          <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest flex items-center gap-2 mb-2"><FileText size={14}/> Bio</label>
          <textarea value={form.bio} onChange={e => setForm({...form, bio: e.target.value})} placeholder="A short bio about yourself..." rows="4" className="w-full p-4 bg-gray-50 border-2 border-transparent rounded-[20px] focus:border-indigo-500 outline-none font-bold text-gray-700 resize-none"></textarea>
        </div>

        <div className="flex flex-col md:flex-row items-center gap-4 pt-4 border-t border-gray-50">
          <button type="submit" className="w-full md:w-auto bg-indigo-600 text-white px-8 py-4 rounded-[20px] font-black hover:bg-indigo-700 transition flex items-center justify-center gap-2">
            Save Profile
          </button>
          {saved && <span className="text-emerald-500 font-bold flex items-center gap-1 animate-in fade-in slide-in-from-left-2"><CheckCircle2 size={18}/> Saved!</span>}
        </div>
      </form>
    </div>
  );
};

export default Profile;
