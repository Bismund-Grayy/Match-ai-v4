import React, { useEffect, useState } from "react";
import { supabase } from "../../../../utils/supabase";
import ProfileSetup from "./profile-setup";
// The Profile component allows users to view and update their personal information.
// It interacts with the 'profiles' table in Supabase.
const Profile = () => {
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showEdit, setShowEdit] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  const fetchProfile = async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();
      
      if (!error) {
        setProfile(data);
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleDeleteAccount = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      setLoading(true);

      // Call the special RPC function to delete the AUTH user
      // This will trigger the 'on_auth_user_deleted' trigger we just made
      const { error: authError } = await supabase.rpc('delete_user_account');
      if (authError) throw authError;

      // Sign out and redirect
      await supabase.auth.signOut();
      
      alert("Your account and all associated data have been permanently removed.");
      window.location.href = "/";
    } catch (error: any) {
      console.error("Error during account deletion:", error.message);
      alert("Failed to delete account: " + error.message);
    } finally {
      setLoading(false);
      setDeleteConfirm(false);
    }
  };

  if (loading) return (
    <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
    </div>
  );

  if (showEdit) {
    return (
      <div className="relative">
        <button 
          onClick={() => setShowEdit(false)}
          className="absolute top-0 right-0 p-2 text-slate-500 hover:text-indigo-600 font-semibold"
        >
          Cancel Edit
        </button>
        <ProfileSetup 
          onComplete={() => {
            setShowEdit(false);
            fetchProfile();
          }} 
          initialData={profile}
        />
      </div>
    );
  }

  if (!profile) return <p className="text-center py-10 text-slate-500">Profile not found.</p>;

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      {/* Action Header */}
      <div className="flex justify-between items-center border-b border-slate-100 pb-4">
        <h2 className="text-2xl font-bold text-slate-800 m-0">Your Profile</h2>
        <div className="flex gap-2">
          <button 
            className="px-4 py-2 bg-indigo-600 text-white rounded-xl font-bold text-sm hover:bg-indigo-700 transition-colors shadow-sm"
            onClick={() => setShowEdit(true)}
          >
            Update
          </button>
          <button 
            className="px-4 py-2 bg-white text-red-600 border border-red-100 rounded-xl font-bold text-sm hover:bg-red-50 transition-colors"
            onClick={() => setDeleteConfirm(true)}
          >
            Delete
          </button>
        </div>
      </div>

      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[100] p-4 backdrop-blur-sm">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border border-red-50">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-6 mx-auto">
              <span className="text-xl font-bold text-red-600">!!!</span>
            </div>
            <h3 className="text-2xl font-bold text-slate-900 mb-2 text-center">Delete Account?</h3>
            <p className="text-slate-500 mb-8 text-center text-sm leading-relaxed">
              This action is <span className="text-red-600 font-bold uppercase">permanent</span>. 
              Your profile, matches, and all chat history will be wiped from our servers immediately. 
              This cannot be undone.
            </p>
            <div className="flex flex-col gap-3">
              <button 
                onClick={handleDeleteAccount}
                disabled={loading}
                className="w-full py-4 rounded-2xl font-bold bg-red-600 text-white hover:bg-red-700 transition-all shadow-lg shadow-red-200 active:scale-95 disabled:opacity-50"
              >
                {loading ? "Wiping Data..." : "Yes, Delete Everything"}
              </button>
              <button 
                onClick={() => setDeleteConfirm(false)}
                disabled={loading}
                className="w-full py-4 rounded-2xl font-bold bg-slate-100 text-slate-600 hover:bg-slate-200 transition-all active:scale-95 disabled:opacity-50"
              >
                I Changed My Mind
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Simplified Profile Card */}
      <div className="bg-white border border-slate-200 rounded-3xl p-8 shadow-sm">
        {/* Top Row: Icon and Username */}
        <div className="flex items-center gap-4 mb-6">
          <div className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center text-white text-3xl font-black shadow-lg shadow-indigo-100">
            {profile.username?.[0].toUpperCase()}
          </div>
          <div>
            <h3 className="text-2xl font-bold text-slate-900 m-0">{profile.username}</h3>
            <p className="text-slate-400 text-[10px] font-mono mt-1 uppercase tracking-widest">User ID: {profile.id.slice(0, 8)}</p>
          </div>
        </div>

        {/* Middle Row: Gender, Location, Zodiac (Tab style) */}
        <div className="flex flex-wrap items-center gap-4 bg-slate-50 border border-slate-100 p-4 rounded-2xl mb-8">
          <div className="flex-1 min-w-[100px]">
            <p className="text-[10px] uppercase font-bold text-slate-400 mb-1">Gender</p>
            <p className="text-sm font-bold text-slate-700">{profile.show_gender ? profile.gender : "Private"}</p>
          </div>
          <div className="w-px h-8 bg-slate-200 hidden sm:block"></div>
          <div className="flex-1 min-w-[100px]">
            <p className="text-[10px] uppercase font-bold text-slate-400 mb-1">Location</p>
            <p className="text-sm font-bold text-slate-700">{profile.location_preference === 'none' ? 'Hidden' : profile.location_preference}</p>
          </div>
          <div className="w-px h-8 bg-slate-200 hidden sm:block"></div>
          <div className="flex-1 min-w-[100px]">
            <p className="text-[10px] uppercase font-bold text-slate-400 mb-1">Zodiac</p>
            <p className="text-sm font-bold text-slate-700">{profile.show_zodiac ? profile.zodiac : "Private"}</p>
          </div>
        </div>

        {/* Bottom Section: Interests Box */}
        <div className="bg-indigo-50/30 border border-indigo-100/50 rounded-2xl p-6">
          <h4 className="text-[10px] uppercase font-black text-indigo-400 mb-4 tracking-widest">Interests</h4>
          {profile.interests && Object.values(profile.interests).some(v => v) ? (
            <div className="flex flex-wrap gap-2">
              {Object.entries(profile.interests)
                .filter(([_, value]) => value === true)
                .map(([interest], index) => (
                  <span 
                    key={index} 
                    className="px-4 py-2 bg-white border border-indigo-50 rounded-xl text-xs font-bold text-indigo-600 shadow-sm"
                  >
                    {interest}
                  </span>
                ))}
            </div>
          ) : (
            <p className="text-slate-400 text-sm italic text-center py-4">No interests added yet.</p>
          )}
        </div>
        
        <div className="mt-8 pt-6 border-t border-slate-50 flex justify-between items-center text-[10px] font-bold text-slate-300 uppercase tracking-widest">
          <span>{profile.nationality || "No Nationality"} • {profile.religion || "No Religion"}</span>
          <span>Last Active: {new Date(profile.last_seen_at).toLocaleDateString()}</span>
        </div>
      </div>
    </div>
  );
};

export default Profile;