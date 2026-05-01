import React, { useEffect, useState } from "react";
import { supabase } from "../../../../utils/supabase";
import ProfileSetup from "./profile-setup";
// The Profile component allows users to view and update their personal information.
// It interacts with the 'profiles' table in Supabase.
const Profile = () => {
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showProfileSetup, setShowProfileSetup] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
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

    fetchProfile();
  }, []);

  if (loading) return <p>Loading profile...</p>;
  if (!profile) return <p>Profile not found.</p>;

  return (
    <div className="max-w-4xl mx-auto p-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <h2 className="text-2xl font-bold text-indigo-600 m-0">Your Profile</h2>
        <button 
          className="px-5 py-2.5 bg-indigo-600 text-white border-none rounded-xl cursor-pointer font-semibold transition-all hover:bg-indigo-700 w-full sm:w-auto"
          onClick={() => alert("Edit profile functionality coming soon!")}
        >
          Edit Profile
        </button>
      </div>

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