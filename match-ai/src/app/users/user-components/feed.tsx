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

    const { error } = await supabase
      .from("friendships")
      .insert([
        {
          user_id_1: currentUser.id,
          user_id_2: profileId,
          status: "pending",
        },
      ]);

    if (!error) {
      await logActivity(currentUser.id, "friend_request_sent", {
        target_id: profileId,
      });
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
    <div className="space-y-8">
      {/* Header */}
      <div className="border-b border-slate-100 pb-6">
        <h2 className="text-3xl font-black text-slate-900 tracking-tight">Discover</h2>
        <p className="text-slate-500 mt-1 font-medium">Find people who resonate with your vibe</p>
      </div>

      {/* Grid */}
      {profiles.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 bg-slate-50 rounded-[2rem] border-2 border-dashed border-slate-200">
          <p className="text-slate-400 font-medium">No new connections found right now.</p>
          <p className="text-slate-400 text-sm">Check back later for fresh matches!</p>
        </div>
      ) : (
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {profiles.map((profile) => (
            <div
              key={profile.id}
              className="group bg-white rounded-3xl shadow-sm border border-slate-100 hover:shadow-xl hover:shadow-indigo-100/50 hover:-translate-y-1 transition-all duration-300 overflow-hidden"
            >
              {/* Profile header / avatar placeholder */}
              <div className="h-36 bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 relative">
                <div className="absolute bottom-0 left-6 translate-y-1/2 w-20 h-20 bg-white rounded-2xl shadow-lg flex items-center justify-center border-4 border-white overflow-hidden">
                  <span className="text-2xl font-black text-indigo-600">
                    {profile.username?.[0].toUpperCase() || "A"}
                  </span>
                </div>
              </div>

              <div className="pt-12 p-6">
                {/* Name */}
                <h3 className="text-xl font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                  {profile.username || "Anonymous User"}
                </h3>

                {/* Tags */}
                <div className="mt-4 flex flex-wrap gap-2">
                  <span className="px-3 py-1 bg-indigo-50 text-indigo-600 text-xs font-bold rounded-full border border-indigo-100">
                    {profile.gender || "No Gender"}
                  </span>
                  <span className="px-3 py-1 bg-purple-50 text-purple-600 text-xs font-bold rounded-full border border-purple-100">
                    {profile.zodiac || "No Sign"}
                  </span>
                </div>

                {/* Interests Preview */}
                {profile.interests && (
                  <div className="mt-4 text-sm text-slate-500 line-clamp-1">
                    Interested in {Object.keys(profile.interests).slice(0, 3).join(", ")}...
                  </div>
                )}

                {/* Action button */}
                <button
                  onClick={() => handleAddFriend(profile.id)}
                  className="mt-6 w-full bg-slate-900 hover:bg-indigo-600 text-white font-bold py-3 rounded-2xl transition-all duration-300 shadow-lg shadow-slate-200 active:scale-95"
                >
                  Send Match Request
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Feed;