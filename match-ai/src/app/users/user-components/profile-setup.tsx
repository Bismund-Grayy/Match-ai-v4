"use client";

import React, { useState, useEffect } from "react";
import { supabase, logActivity } from "../../../../utils/supabase";

// Zodiac calculation utility function
const getZodiacSign = (dateString: string) => {
  if (!dateString) return "";
  const date = new Date(dateString);
  const day = date.getDate();
  const month = date.getMonth() + 1;

  if ((month === 1 && day >= 20) || (month === 2 && day <= 18)) return "Aquarius";
  if ((month === 2 && day >= 19) || (month === 3 && day <= 20)) return "Pisces";
  if ((month === 3 && day >= 21) || (month === 4 && day <= 19)) return "Aries";
  if ((month === 4 && day >= 20) || (month === 5 && day <= 20)) return "Taurus";
  if ((month === 5 && day >= 21) || (month === 6 && day <= 20)) return "Gemini";
  if ((month === 6 && day >= 21) || (month === 7 && day <= 22)) return "Cancer";
  if ((month === 7 && day >= 23) || (month === 8 && day <= 22)) return "Leo";
  if ((month === 8 && day >= 23) || (month === 9 && day <= 22)) return "Virgo";
  if ((month === 9 && day >= 23) || (month === 10 && day <= 22)) return "Libra";
  if ((month === 10 && day >= 23) || (month === 11 && day <= 21)) return "Scorpio";
  if ((month === 11 && day >= 22) || (month === 12 && day <= 21)) return "Sagittarius";
  if ((month === 12 && day >= 22) || (month === 1 && day <= 19)) return "Capricorn";
  return "";
};

const INTEREST_OPTIONS = [
  "Anime", "Coding", "Farming", "Fiction", "Writing", "Cooking", "Gaming", 
  "History", "Martial Arts", "Movies", "Nature", "Books", "Pets", "Crafting", 
  "Arts", "Singing", "Fitness", "Astrology", "Cars", "Travel", "Sports", 
  "Business", "Life", "Education", "LGBTQ"
];

const RELIGION_OPTIONS = [
  "Christianity", "Islam", "Hinduism", "Buddhism", "Sikhism", "Judaism", 
  "Agnostic", "Atheistic", "Non-religious", "Other"
];

const NATIONALITY_OPTIONS = [
  "American", "British", "Canadian", "Chinese", "French", "German", "Indian", "Japanese", "Other"
];

const ProfileSetup = ({ onComplete, initialData }: { onComplete: () => void, initialData?: any }) => {
  const [loading, setLoading] = useState(false);
  const [userId, setUserId] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [username, setUsername] = useState<string>("");
  const [formData, setFormData] = useState({
    gender: initialData?.gender || "",
    show_gender: initialData?.show_gender ?? true,
    birthday: initialData?.birthday || "",
    show_birthday: initialData?.show_birthday ?? true,
    zodiac: initialData?.zodiac || "",
    show_zodiac: initialData?.show_zodiac ?? true,
    location_preference: initialData?.location_preference || "none",
    nationality: initialData?.nationality || "",
    religion: initialData?.religion || "",
    interests: initialData?.interests || {} as Record<string, boolean>,
  });

  useEffect(() => {
    // Initialize interests as false only if no initialData
    if (!initialData) {
      const initialInterests: Record<string, boolean> = {};
      INTEREST_OPTIONS.forEach(interest => {
        initialInterests[interest] = false;
      });
      setFormData(prev => ({ ...prev, interests: initialInterests }));
    }

    const fetchUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUserId(user.id);
        setUsername(user.user_metadata.username || "");
      }
    };
    fetchUser();
  }, [initialData]);

  useEffect(() => {
    if (formData.birthday) {
      setFormData(prev => ({ ...prev, zodiac: getZodiacSign(formData.birthday) }));
    }
  }, [formData.birthday]);

  const handleInterestChange = (interest: string) => {
    setFormData(prev => ({
      ...prev,
      interests: {
        ...prev.interests,
        [interest]: !prev.interests[interest]
      }
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          gender: formData.gender,
          show_gender: formData.show_gender,
          birthday: formData.birthday,
          show_birthday: formData.show_birthday,
          zodiac: formData.zodiac,
          show_zodiac: formData.show_zodiac,
          location_preference: formData.location_preference,
          nationality: formData.nationality,
          religion: formData.religion,
          interests: formData.interests,
          is_profile_complete: true,
        })
        .eq("id", userId);

      if (updateError) throw updateError;
      onComplete();
    } catch (err: any) {
      setError(err.message || "An error occurred while saving your profile.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto my-8 p-6 md:p-8 border border-slate-200 rounded-2xl bg-white shadow-lg">
      <h2 className="text-2xl font-bold text-indigo-600 mb-2">Complete Your Profile</h2>
      <p className="text-sm text-slate-500 mb-6">Unique ID: {userId}</p>

      {error && (
        <div className="p-4 bg-red-50 text-red-700 rounded-lg mb-6 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="block mb-2 font-semibold text-slate-700">Gender:</label>
          <select 
            value={formData.gender} 
            onChange={(e) => setFormData(prev => ({ ...prev, gender: e.target.value }))} 
            required 
            className="block w-full p-3 rounded-xl border border-slate-300 mb-2 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition"
          >
            <option value="">Select Gender</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Other">Other</option>
          </select>
          <label className="text-sm text-slate-500 flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={formData.show_gender} onChange={(e) => setFormData(prev => ({ ...prev, show_gender: e.target.checked }))} className="w-4 h-4 rounded text-indigo-600" /> 
            Show gender on profile
          </label>
        </div>

        <div>
          <label className="block mb-2 font-semibold text-slate-700">Birthday:</label>
          <input 
            type="date" 
            value={formData.birthday} 
            onChange={(e) => setFormData(prev => ({ ...prev, birthday: e.target.value }))} 
            required 
            className="block w-full p-3 rounded-xl border border-slate-300 mb-2 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition" 
          />
          <label className="text-sm text-slate-500 flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={formData.show_birthday} onChange={(e) => setFormData(prev => ({ ...prev, show_birthday: e.target.checked }))} className="w-4 h-4 rounded text-indigo-600" /> 
            Show birthday on profile
          </label>
        </div>

        {formData.birthday && (
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
            <p className="text-slate-700 m-0"><strong>Auto Zodiac:</strong> {formData.zodiac}</p>
            <label className="text-sm text-slate-500 flex items-center gap-2 mt-2 cursor-pointer">
              <input type="checkbox" checked={formData.show_zodiac} onChange={(e) => setFormData(prev => ({ ...prev, show_zodiac: e.target.checked }))} className="w-4 h-4 rounded text-indigo-600" /> 
              Show zodiac on profile
            </label>
          </div>
        )}

        <div>
          <h3 className="text-lg font-semibold text-slate-700 mb-3 border-b border-slate-100 pb-2">Interests</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
            {INTEREST_OPTIONS.map((interest) => (
              <label key={interest} className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer hover:text-indigo-600 transition">
                <input
                  type="checkbox"
                  checked={formData.interests[interest] || false}
                  onChange={() => handleInterestChange(interest)}
                  className="w-4 h-4 rounded text-indigo-600 cursor-pointer"
                />
                {interest}
              </label>
            ))}
          </div>
        </div>

        <div>
          <label className="block mb-2 font-semibold text-slate-700">Location Preference:</label>
          <div className="flex flex-wrap gap-4">
            <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
              <input type="radio" value="city" checked={formData.location_preference === 'city'} onChange={(e) => setFormData(prev => ({ ...prev, location_preference: e.target.value }))} className="w-4 h-4 text-indigo-600" /> 
              Show City
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
              <input type="radio" value="area" checked={formData.location_preference === 'area'} onChange={(e) => setFormData(prev => ({ ...prev, location_preference: e.target.value }))} className="w-4 h-4 text-indigo-600" /> 
              Show Area
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
              <input type="radio" value="none" checked={formData.location_preference === 'none'} onChange={(e) => setFormData(prev => ({ ...prev, location_preference: e.target.value }))} className="w-4 h-4 text-indigo-600" /> 
              Don't Show
            </label>
          </div>
        </div>

        <div>
          <label className="block mb-2 font-semibold text-slate-700">Nationality:</label>
          <input 
            type="text" 
            value={formData.nationality} 
            onChange={(e) => setFormData(prev => ({ ...prev, nationality: e.target.value }))} 
            placeholder="e.g. Filipino"
            className="block w-full p-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition" 
          />
        </div>

        <div>
          <label className="block mb-2 font-semibold text-slate-700">Religion:</label>
          <input 
            type="text" 
            value={formData.religion} 
            onChange={(e) => setFormData(prev => ({ ...prev, religion: e.target.value }))} 
            placeholder="e.g. Christian"
            className="block w-full p-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition" 
          />
        </div>

        <button 
          type="submit" 
          disabled={loading} 
          className={`w-full p-4 rounded-xl font-bold text-white transition-all shadow-md hover:shadow-lg ${
            loading ? "bg-slate-400 cursor-not-allowed" : "bg-indigo-600 hover:bg-indigo-700"
          }`}
        >
          {loading ? "Saving your profile..." : "Complete Setup"}
        </button>
      </form>
    </div>
  );
};

export default ProfileSetup;
