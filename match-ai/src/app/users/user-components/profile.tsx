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
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // In a real app, you'd call a Supabase Edge Function or similar to delete the auth user.
    // Here we'll delete the profile and sign out.
    const { error } = await supabase.from('profiles').delete().eq('id', user.id);
    
    if (error) {
      alert("Error deleting account: " + error.message);
    } else {
      await supabase.auth.signOut();
      window.location.href = "/";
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
    <div className="max-w-4xl mx-auto p-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <h2 className="text-2xl font-bold text-indigo-600 m-0">Your Profile</h2>
        <div className="flex gap-2 w-full sm:w-auto">
          <button 
            className="flex-1 sm:flex-none px-5 py-2.5 bg-indigo-600 text-white border-none rounded-xl cursor-pointer font-semibold transition-all hover:bg-indigo-700 shadow-sm"
            onClick={() => setShowEdit(true)}
          >
            Update Profile
          </button>
          <button 
            className="flex-1 sm:flex-none px-5 py-2.5 bg-red-50 text-red-600 border border-red-100 rounded-xl cursor-pointer font-semibold transition-all hover:bg-red-100 shadow-sm"
            onClick={() => setDeleteConfirm(true)}
          >
            Delete Account
          </button>
        </div>
      </div>

      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-xl">
            <h3 className="text-xl font-bold text-slate-800 mb-2">Delete Account?</h3>
            <p className="text-slate-500 mb-6 text-sm">This action is permanent and cannot be undone. All your messages and matches will be lost.</p>
            <div className="flex gap-3">
              <button 
                onClick={() => setDeleteConfirm(false)}
                className="flex-1 py-2.5 rounded-xl font-semibold bg-slate-100 text-slate-600 hover:bg-slate-200 transition"
              >
                Cancel
              </button>
              <button 
                onClick={handleDeleteAccount}
                className="flex-1 py-2.5 rounded-xl font-semibold bg-red-600 text-white hover:bg-red-700 transition"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Identity Card */}
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-700 mb-4 border-b border-gray-100 pb-2">Identity</h3>
          <div className="flex flex-col gap-3">
            <p className="m-0"><strong>Username:</strong> <span className="text-slate-600">{profile.username}</span></p>
            <p className="m-0 text-xs text-slate-400"><strong>ID:</strong> {profile.id}</p>
            {profile.show_gender && (
              <p className="m-0"><strong>Gender:</strong> <span className="text-slate-600">{profile.gender}</span></p>
            )}
            {profile.nationality && (
              <p className="m-0"><strong>Nationality:</strong> <span className="text-slate-600">{profile.nationality}</span></p>
            )}
            {profile.religion && (
              <p className="m-0"><strong>Religion:</strong> <span className="text-slate-600">{profile.religion}</span></p>
            )}
          </div>
        </div>

        {/* Life & Zodiac Card */}
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-700 mb-4 border-b border-gray-100 pb-2">Life Details</h3>
          <div className="flex flex-col gap-3">
            {profile.show_birthday && (
              <p className="m-0"><strong>Birthday:</strong> <span className="text-slate-600">{profile.birthday}</span></p>
            )}
            {profile.show_zodiac && (
              <div className="flex items-center gap-2">
                <p className="m-0"><strong>Zodiac:</strong> <span className="text-indigo-600 font-semibold">{profile.zodiac}</span></p>
              </div>
            )}
            <p className="m-0"><strong>Location:</strong> <span className="text-slate-600">{profile.location_preference === 'none' ? 'Hidden' : `Showing ${profile.location_preference}`}</span></p>
            <p className="m-0"><strong>Last Active:</strong> <span className="text-slate-600 text-sm">{new Date(profile.last_seen_at).toLocaleString()}</span></p>
          </div>
        </div>

        {/* Interests Card */}
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm md:col-span-2">
          <h3 className="text-lg font-semibold text-slate-700 mb-4 border-b border-gray-100 pb-2">Interests & Passion</h3>
          {profile.interests && profile.interests.length > 0 ? (
            <div className="flex flex-wrap gap-4">
              {profile.interests.map((interest: any, index: number) => (
                <div key={index} className="bg-indigo-50 px-4 py-3 rounded-xl border border-indigo-100 flex-1 min-w-[140px]">
                  <span className="font-semibold text-indigo-600 block">{interest.name}</span>
                  <div className="text-xs text-indigo-400 mt-1">
                    Level: {'★'.repeat(interest.level)}{'☆'.repeat(5-interest.level)}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-400 italic">No interests added yet.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Profile;