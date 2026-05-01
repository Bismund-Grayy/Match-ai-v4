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
    <div className="max-w-4xl mx-auto p-2">
      {/* 🚀 Top Action Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 mb-10 border-b border-slate-100 pb-8">
        <div>
          <h2 className="text-3xl font-black text-slate-900 tracking-tight m-0">Your Profile</h2>
          <p className="text-slate-500 font-medium mt-1">Manage your identity and preferences</p>
        </div>
        <div className="flex gap-3 w-full sm:w-auto">
          <button 
            className="flex-1 sm:flex-none px-6 py-3 bg-indigo-600 text-white rounded-2xl font-bold transition-all hover:bg-indigo-700 hover:shadow-lg hover:shadow-indigo-200 active:scale-95 shadow-md"
            onClick={() => setShowEdit(true)}
          >
            Update Profile
          </button>
          <button 
            className="flex-1 sm:flex-none px-6 py-3 bg-white text-red-600 border border-red-100 rounded-2xl font-bold transition-all hover:bg-red-50 active:scale-95 shadow-sm"
            onClick={() => setDeleteConfirm(true)}
          >
            Delete Account
          </button>
        </div>
      </div>

      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[100] p-4 backdrop-blur-sm">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border border-red-50">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-6 mx-auto">
              <span className="text-3xl">⚠️</span>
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* 🆔 Identity Card */}
        <div className="lg:col-span-1 space-y-8">
          <div className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm space-y-6">
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="w-24 h-24 bg-gradient-to-tr from-indigo-600 to-purple-600 rounded-3xl shadow-xl flex items-center justify-center text-white text-4xl font-black">
                {profile.username?.[0].toUpperCase()}
              </div>
              <div>
                <h3 className="text-2xl font-black text-slate-900">{profile.username}</h3>
                <p className="text-slate-400 text-xs font-mono mt-1">ID: {profile.id.slice(0, 8)}...</p>
              </div>
            </div>
            
            <div className="space-y-4 pt-4 border-t border-slate-50">
              <div className="flex justify-between items-center">
                <span className="text-slate-400 font-bold text-xs uppercase tracking-wider">Gender</span>
                <span className="text-slate-900 font-bold bg-slate-50 px-3 py-1 rounded-lg border border-slate-100">{profile.show_gender ? profile.gender : "Private"}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400 font-bold text-xs uppercase tracking-wider">Nationality</span>
                <span className="text-slate-900 font-bold bg-slate-50 px-3 py-1 rounded-lg border border-slate-100">{profile.nationality || "—"}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400 font-bold text-xs uppercase tracking-wider">Religion</span>
                <span className="text-slate-900 font-bold bg-slate-50 px-3 py-1 rounded-lg border border-slate-100">{profile.religion || "—"}</span>
              </div>
            </div>
          </div>
        </div>

        {/* 🌟 Details & Interests */}
        <div className="lg:col-span-2 space-y-8">
          {/* Life Details */}
          <div className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm">
            <h3 className="text-lg font-black text-slate-900 mb-6 flex items-center gap-2">
              <span className="w-2 h-6 bg-indigo-600 rounded-full"></span>
              Life Details
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="p-5 bg-indigo-50/50 rounded-2xl border border-indigo-100/50">
                <p className="text-indigo-400 font-bold text-xs uppercase tracking-wider mb-1">Birthday</p>
                <p className="text-indigo-900 font-black text-lg">{profile.show_birthday ? profile.birthday : "Private"}</p>
              </div>
              <div className="p-5 bg-purple-50/50 rounded-2xl border border-purple-100/50">
                <p className="text-purple-400 font-bold text-xs uppercase tracking-wider mb-1">Zodiac Sign</p>
                <p className="text-purple-900 font-black text-lg">{profile.show_zodiac ? profile.zodiac : "Private"}</p>
              </div>
              <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100 sm:col-span-2 flex justify-between items-center">
                <div>
                  <p className="text-slate-400 font-bold text-xs uppercase tracking-wider mb-1">Location</p>
                  <p className="text-slate-900 font-black">{profile.location_preference === 'none' ? 'Hidden from public' : `Visible: ${profile.location_preference}`}</p>
                </div>
                <span className="text-2xl">📍</span>
              </div>
            </div>
          </div>

          {/* Interests */}
          <div className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm">
            <h3 className="text-lg font-black text-slate-900 mb-6 flex items-center gap-2">
              <span className="w-2 h-6 bg-purple-600 rounded-full"></span>
              Passions & Interests
            </h3>
            {profile.interests && Object.values(profile.interests).some(v => v) ? (
              <div className="flex flex-wrap gap-3">
                {Object.entries(profile.interests)
                  .filter(([_, value]) => value === true)
                  .map(([interest], index) => (
                    <span 
                      key={index} 
                      className="px-5 py-2.5 bg-white border border-slate-100 rounded-2xl font-bold text-slate-700 shadow-sm hover:border-indigo-200 hover:text-indigo-600 transition-all cursor-default"
                    >
                      {interest}
                    </span>
                  ))}
              </div>
            ) : (
              <div className="text-center py-10 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-100">
                <p className="text-slate-400 font-medium italic">No interests highlighted yet.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;