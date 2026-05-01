"use client";

import React, { useState, useEffect } from "react";
import { supabase, logActivity } from "../../../../utils/supabase";

const Feed = () => {
  const [profiles, setProfiles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);

  useEffect(() => {
    const fetchProfiles = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setCurrentUser(user);

      if (user) {
        const { data: profilesData } = await supabase
          .from("profiles")
          .select("*")
          .neq("id", user.id)
          .eq("is_profile_complete", true); // Only show users who finished setup

        const { data: friendshipsData } = await supabase
          .from("friendships")
          .select("user_id_1, user_id_2, status")
          .or(`user_id_1.eq.${user.id},user_id_2.eq.${user.id}`);

        const friendIds = (friendshipsData || []).map((f) =>
          f.user_id_1 === user.id ? f.user_id_2 : f.user_id_1
        );

        const filtered = (profilesData || []).filter(
          (p) => !friendIds.includes(p.id)
        );

        setProfiles(filtered);
      }

      setLoading(false);
    };

    fetchProfiles();
  }, []);

  const handleAddFriend = async (profileId: string) => {
    if (!currentUser) return;

    try {
      const { error } = await supabase
        .from("friendships")
        .insert([
          {
            user_id_1: currentUser.id,
            user_id_2: profileId,
            status: "pending",
          },
        ]);

      if (error) throw error;

      await logActivity(currentUser.id, "friend_request_sent", {
        target_id: profileId,
      });

      // Provide visual feedback (e.g., removing the profile from the list)
      setProfiles(prev => prev.filter(p => p.id !== profileId));
      alert("Match request sent!");
    } catch (err: any) {
      console.error("Error sending match request:", err.message);
      alert("Failed to send request: " + err.message);
    }
  };

  if (loading) {
    return (
      <div className="text-center text-gray-500 py-10">
        Loading profiles...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-100 pb-4">
        <h2 className="text-2xl font-bold text-slate-800">Discover</h2>
      </div>

      {profiles.length === 0 ? (
        <div className="text-center py-10 bg-slate-50 rounded-xl border border-slate-200 text-slate-400">
          No new connections found.
        </div>
      ) : (
        <div className="flex flex-col gap-4 max-w-xl mx-auto">
          {profiles.map((profile) => (
            <div key={profile.id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all w-full">
              {/* Top Row: Icon and Username */}
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center text-indigo-600 font-bold">
                  {profile.username?.[0].toUpperCase() || "U"}
                </div>
                <h3 className="font-bold text-slate-800 truncate">{profile.username || "Anonymous"}</h3>
              </div>

              {/* Middle Row: Gender, Location, Zodiac */}
              <div className="flex flex-wrap gap-2 mb-4 text-xs font-semibold text-slate-500 bg-slate-50 p-2 rounded-xl border border-slate-100">
                <span>{profile.gender || "Gender"}</span>
                <span className="text-slate-300">•</span>
                <span>{profile.location_preference || "Location"}</span>
                <span className="text-slate-300">•</span>
                <span>{profile.zodiac || "Zodiac"}</span>
              </div>

              {/* Bottom Section: Interests Box */}
              <div className="bg-indigo-50/30 border border-indigo-100/50 rounded-xl p-3 mb-4 min-h-[60px]">
                <p className="text-[10px] uppercase font-bold text-indigo-400 mb-2 tracking-wider">Interests</p>
                <div className="flex flex-wrap gap-1">
                  {profile.interests && Object.entries(profile.interests)
                    .filter(([_, v]) => v)
                    .slice(0, 4)
                    .map(([name]) => (
                      <span key={name} className="px-2 py-0.5 bg-white border border-indigo-100 rounded-md text-[10px] text-indigo-600 font-medium">
                        {name}
                      </span>
                    )) || <span className="text-slate-300 text-[10px]">No interests listed</span>}
                </div>
              </div>

              <button
                onClick={() => handleAddFriend(profile.id)}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 rounded-xl transition-colors text-sm shadow-sm"
              >
                Match Request
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Feed;