import React, { useState, useEffect } from 'react';
import { Building, Users, UserPlus, Shield, Plus, Mail, Activity, X, CheckCircle2 } from 'lucide-react';

const API_URL = 'http://localhost:5000/api';

const Organization = ({ token, user }) => {
  const [orgs, setOrgs] = useState([]);
  const [selectedOrg, setSelectedOrg] = useState(null);
  const [orgDetails, setOrgDetails] = useState(null); // { org, teams }
  
  const [newOrgName, setNewOrgName] = useState('');
  const [newTeamName, setNewTeamName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');

  // Manager inspection states
  const [inspectingMember, setInspectingMember] = useState(null); // { id, name }
  const [inspectDate, setInspectDate] = useState(new Date().toISOString().split('T')[0]);
  const [inspectData, setInspectData] = useState(null);
  const [newTaskInput, setNewTaskInput] = useState('');

  const fetchOrgs = async () => {
    const res = await fetch(`${API_URL}/orgs`, { headers: { 'Authorization': `Bearer ${token}` }});
    const data = await res.json();
    setOrgs(data);
    if (data.length > 0 && !selectedOrg) {
        setSelectedOrg(data[0]._id);
    }
  };

  const fetchOrgDetails = async (orgId) => {
    const res = await fetch(`${API_URL}/orgs/${orgId}/details`, { headers: { 'Authorization': `Bearer ${token}` }});
    const data = await res.json();
    if (!data.error) setOrgDetails(data);
  };

  useEffect(() => {
    fetchOrgs();
  }, []);

  useEffect(() => {
    if (selectedOrg) fetchOrgDetails(selectedOrg);
  }, [selectedOrg]);

  const handleCreateOrg = async (e) => {
    e.preventDefault();
    if (!newOrgName) return;
    const res = await fetch(`${API_URL}/orgs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ name: newOrgName })
    });
    if (res.ok) {
        setNewOrgName('');
        fetchOrgs();
    }
  };

  const handleCreateTeam = async (e) => {
    e.preventDefault();
    if (!newTeamName || !selectedOrg) return;
    const res = await fetch(`${API_URL}/teams`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ name: newTeamName, orgId: selectedOrg, ownerId: user.id })
    });
    const data = await res.json();
    if (res.ok) {
        setNewTeamName('');
        fetchOrgDetails(selectedOrg);
    } else {
        alert(data.error);
    }
  };

  const handleInvite = async (e, teamId = null) => {
    e.preventDefault();
    if (!inviteEmail || !selectedOrg) return;
    const res = await fetch(`${API_URL}/invites`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ toEmail: inviteEmail, orgId: selectedOrg, teamId })
    });
    const data = await res.json();
    if (res.ok) {
        setInviteEmail('');
        alert('Invitation sent successfully! The user will also receive an email.');
    } else {
        alert(data.error);
    }
  };

  const handleInspect = async (member) => {
    setInspectingMember(member);
    await fetchMemberData(member.id, inspectDate);
  };

  const fetchMemberData = async (memberId, date) => {
    try {
        const res = await fetch(`${API_URL}/manager/orgs/${selectedOrg}/members/${memberId}/tasks/${date}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        if (data.error) {
            alert(data.error);
            setInspectingMember(null);
        } else {
            setInspectData(data);
        }
    } catch (e) {
        console.error(e);
    }
  };

  useEffect(() => {
    if (inspectingMember) {
        fetchMemberData(inspectingMember.id, inspectDate);
    }
  }, [inspectDate]);

  const handleAssignTask = async (e) => {
    e.preventDefault();
    if (!newTaskInput || !inspectingMember) return;
    try {
        const res = await fetch(`${API_URL}/manager/orgs/${selectedOrg}/members/${inspectingMember.id}/tasks/${inspectDate}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ text: newTaskInput })
        });
        const data = await res.json();
        if (!data.error) {
            setInspectData(data);
            setNewTaskInput('');
        }
    } catch (e) {
        console.error(e);
    }
  };

  if (orgs.length === 0) {
    return (
        <div className="max-w-2xl mx-auto bg-white p-10 rounded-[40px] shadow-sm border border-gray-100 text-center animate-in fade-in zoom-in duration-300">
            <Building size={48} className="mx-auto text-indigo-200 mb-6" />
            <h2 className="text-2xl font-black mb-2">You don't belong to any organizations</h2>
            <p className="text-gray-400 mb-8 font-bold">Create one to start collaborating with your team.</p>
            
            <form onSubmit={handleCreateOrg} className="flex flex-col md:flex-row gap-4">
                <input type="text" value={newOrgName} onChange={e=>setNewOrgName(e.target.value)} placeholder="Organization Name..." className="flex-1 p-4 bg-gray-50 border-2 border-transparent rounded-[20px] focus:border-indigo-500 outline-none font-bold" required />
                <button type="submit" className="w-full md:w-auto bg-indigo-600 text-white px-8 py-4 rounded-[20px] font-black hover:bg-indigo-700 transition">Create</button>
            </form>
        </div>
    );
  }

  // Check if current user is an admin of the selected org
  const isOrgAdmin = orgDetails?.org.members.some(m => m.userId._id === user.id && m.role === 'admin');

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in zoom-in duration-300 pb-20 relative">
      
      {/* Inspect Member Overlay */}
      {inspectingMember && inspectData && (
          <div className="fixed inset-0 z-[100] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 md:p-6 animate-in fade-in duration-200">
              <div className="bg-white w-full max-w-2xl rounded-[30px] md:rounded-[40px] shadow-2xl p-6 md:p-8 max-h-[85vh] overflow-y-auto">
                  <div className="flex justify-between items-start md:items-center mb-6 md:mb-8 gap-4">
                      <div className="flex flex-col">
                        <h2 className="text-xl md:text-2xl font-black">Tracking: {inspectingMember.name}</h2>
                        <input type="date" value={inspectDate} onChange={e=>setInspectDate(e.target.value)} className="mt-2 text-sm font-bold text-indigo-600 bg-indigo-50 px-3 py-1.5 rounded-lg outline-none w-full max-w-[160px]" />
                      </div>
                      <button onClick={() => setInspectingMember(null)} className="p-2 bg-gray-100 text-gray-400 rounded-full hover:bg-gray-200 shrink-0"><X size={20}/></button>
                  </div>

                  <div className="space-y-6">
                      <form onSubmit={handleAssignTask} className="flex flex-col md:flex-row gap-2">
                          <input type="text" value={newTaskInput} onChange={e=>setNewTaskInput(e.target.value)} placeholder={`Assign task...`} className="flex-1 p-3 md:p-4 bg-gray-50 rounded-xl md:rounded-2xl font-bold outline-none border-2 border-transparent focus:border-indigo-100" />
                          <button type="submit" className="bg-indigo-600 text-white px-6 py-3 md:py-0 rounded-xl md:rounded-2xl font-black hover:bg-indigo-700">Assign</button>
                      </form>

                      <div className="space-y-3">
                          {inspectData.tasks.map(t => (
                              <div key={t.id} className="flex items-center gap-4 p-4 bg-gray-50 rounded-2xl">
                                  <div className={`w-6 h-6 rounded-lg flex items-center justify-center border-2 ${t.completed ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-gray-300'}`}>
                                      {t.completed && <CheckCircle2 size={14} />}
                                  </div>
                                  <span className={`font-bold flex-1 ${t.completed ? 'line-through text-gray-400' : 'text-gray-700'}`}>{t.text}</span>
                                  {t.assignedBy && <span className="text-[10px] uppercase font-black tracking-widest text-indigo-400 bg-indigo-50 px-2 py-1 rounded">Assigned</span>}
                              </div>
                          ))}
                          {inspectData.tasks.length === 0 && <p className="text-center text-gray-400 font-bold p-6">No tasks for this date.</p>}
                      </div>
                  </div>
              </div>
          </div>
      )}

      {/* Top Bar for Org Selection & Creation */}
      <div className="bg-white p-5 md:p-6 rounded-[25px] md:rounded-[30px] shadow-sm border border-gray-100 flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4">
        <div className="flex items-center gap-4">
            <Building className="text-indigo-600 hidden md:block" size={24} />
            <select value={selectedOrg || ''} onChange={(e) => setSelectedOrg(e.target.value)} className="flex-1 bg-gray-50 p-3 rounded-xl font-bold outline-none border-2 border-transparent focus:border-indigo-200 cursor-pointer">
                {orgs.map(o => <option key={o._id} value={o._id}>{o.name}</option>)}
            </select>
        </div>
        <form onSubmit={handleCreateOrg} className="flex gap-2">
            <input type="text" value={newOrgName} onChange={e=>setNewOrgName(e.target.value)} placeholder="New Org Name..." className="flex-1 p-3 bg-gray-50 rounded-xl font-bold outline-none text-sm w-full md:w-40" />
            <button type="submit" className="bg-indigo-50 text-indigo-600 px-4 py-3 rounded-xl font-black text-sm flex items-center justify-center gap-1 shrink-0"><Plus size={16}/> <span className="hidden md:inline">New Org</span></button>
        </form>
      </div>

      {orgDetails && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              
              {/* Organization Members List */}
              <div className="lg:col-span-1 bg-white p-8 rounded-[40px] shadow-sm border border-gray-100">
                <h3 className="text-xl font-black mb-6 flex items-center gap-2"><Users className="text-indigo-500" size={20}/> Org Members</h3>
                <div className="space-y-4 mb-8">
                    {orgDetails.org.members.map((m, idx) => (
                        <div key={idx} className="flex items-center gap-3 p-3 bg-gray-50 rounded-2xl group relative">
                            <div className="w-10 h-10 bg-indigo-100 text-indigo-600 rounded-xl flex items-center justify-center font-black">
                                {m.userId.name.charAt(0).toUpperCase()}
                            </div>
                            <div className="flex-1 overflow-hidden">
                                <p className="font-bold text-sm text-gray-800 truncate">{m.userId.name}</p>
                                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest truncate">{m.role}</p>
                            </div>
                            {m.role === 'admin' && <Shield size={16} className="text-amber-500" title="Admin"/>}
                            
                            {/* Inspect Button for Admins */}
                            {isOrgAdmin && m.userId._id !== user.id && (
                                <button onClick={() => handleInspect({ id: m.userId._id, name: m.userId.name })} className="absolute right-2 p-2 bg-indigo-600 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity shadow-lg" title="Inspect Progress">
                                    <Activity size={14} />
                                </button>
                            )}
                        </div>
                    ))}
                </div>

                {isOrgAdmin && (
                    <div className="pt-6 border-t border-gray-100">
                        <h4 className="text-[10px] font-black uppercase text-gray-400 tracking-widest mb-4">Invite to Organization</h4>
                        <form onSubmit={e => handleInvite(e)} className="space-y-3">
                            <input type="email" value={inviteEmail} onChange={e=>setInviteEmail(e.target.value)} placeholder="Email Address..." className="w-full p-3 bg-gray-50 rounded-xl font-bold outline-none text-sm" required />
                            <button type="submit" className="w-full bg-indigo-600 text-white py-3 rounded-xl font-black text-sm flex items-center justify-center gap-2 hover:bg-indigo-700 transition"><Mail size={16}/> Send Invite</button>
                        </form>
                    </div>
                )}
              </div>

              {/* Teams Section */}
              <div className="lg:col-span-2 space-y-6">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-indigo-900 p-6 md:p-8 rounded-[25px] md:rounded-[35px] text-white shadow-xl relative overflow-hidden">
                    <div className="relative z-10">
                        <h2 className="text-2xl md:text-3xl font-black mb-1 md:mb-2">{orgDetails.org.name} Teams</h2>
                        <p className="text-indigo-200 font-bold text-xs md:text-sm">{orgDetails.teams.length} Teams established</p>
                    </div>
                    {isOrgAdmin && (
                        <form onSubmit={handleCreateTeam} className="w-full md:w-auto relative z-10 flex gap-2 bg-white/10 p-2 rounded-2xl backdrop-blur-sm">
                            <input type="text" value={newTeamName} onChange={e=>setNewTeamName(e.target.value)} placeholder="New Team Name..." className="flex-1 p-3 bg-white text-gray-800 rounded-xl font-bold outline-none text-sm md:w-48" required />
                            <button type="submit" className="bg-white text-indigo-900 px-4 md:px-6 py-3 rounded-xl font-black text-sm hover:bg-gray-50 transition shadow-lg shrink-0">Create</button>
                        </form>
                    )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {orgDetails.teams.map(team => {
                        const isTeamOwner = team.ownerId._id === user.id;
                        return (
                        <div key={team._id} className="bg-white p-6 rounded-[30px] border border-gray-100 shadow-sm hover:border-indigo-200 transition-all">
                            <h3 className="text-lg font-black mb-1">{team.name}</h3>
                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-6 flex items-center gap-1"><Shield size={10}/> Owner: {team.ownerId.name}</p>
                            
                            <div className="flex flex-col gap-2 mb-6">
                                {team.members.map((member, idx) => (
                                    <div key={idx} className="flex items-center justify-between bg-gray-50 p-2 rounded-xl group relative">
                                        <div className="flex items-center gap-2">
                                            <div title={member.name} className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-black text-xs">
                                                {member.name.charAt(0).toUpperCase()}
                                            </div>
                                            <span className="text-xs font-bold text-gray-700">{member.name}</span>
                                        </div>
                                        
                                        {/* Inspect Button for Team Owners */}
                                        {(isOrgAdmin || isTeamOwner) && member._id !== user.id && (
                                            <button onClick={() => handleInspect({ id: member._id, name: member.name })} className="p-1.5 bg-indigo-600 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity" title="Inspect Progress">
                                                <Activity size={12} />
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>
                            
                            {(isOrgAdmin || isTeamOwner) && (
                                <form onSubmit={e => handleInvite(e, team._id)} className="flex gap-2">
                                    <input type="email" value={inviteEmail} onChange={e=>setInviteEmail(e.target.value)} placeholder="Invite to team..." className="flex-1 p-2 bg-gray-50 rounded-lg font-bold outline-none text-xs" />
                                    <button type="submit" className="bg-indigo-50 text-indigo-600 p-2 rounded-lg font-black hover:bg-indigo-100 transition"><UserPlus size={16}/></button>
                                </form>
                            )}
                        </div>
                    )})}
                    {orgDetails.teams.length === 0 && <div className="md:col-span-2 text-center p-12 text-gray-400 font-bold border-2 border-dashed border-gray-200 rounded-[30px]">No teams have been created in this organization yet.</div>}
                </div>
              </div>
          </div>
      )}
    </div>
  );
};

export default Organization;
