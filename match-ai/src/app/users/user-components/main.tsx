"use client";

import React, { useState, useEffect } from "react";
import ChatInterface from "./chat-interface";
import Feed from "./feed";
import FriendList from "./friend-list";
import Logout from "./logout";
import MessageRequest from "./message-request";
import Profile from "./profile";
import ProfileSetup from "./profile-setup";
import { supabase } from "../../../../utils/supabase";

type ActiveView = 'feed' | 'profile' | 'friends' | 'messages' | 'chat' | 'setup';

export default function Main() {
  const [activeView, setActiveView] = useState<ActiveView>('feed');
  const [user, setUser] = useState<any>(null);
  const [isProfileComplete, setIsProfileComplete] = useState<boolean | null>(null);
  const [selectedChatFriend, setSelectedChatFriend] = useState<any>(null);

  useEffect(() => {
    // We'll define the channel variable but initialize it inside status check to ensure proper cleanup
    let channel: any;

    const getUser = async () => {
      try {
        const { data: { user: currentUser } } = await supabase.auth.getUser();
        setUser(currentUser);

        if (currentUser) {
          // 1. Initialize Presence Channel
          channel = supabase.channel('online-users');

          channel
            .on('presence', { event: 'sync' }, () => {
              console.log('Online users synced:', channel.presenceState());
            })
            .subscribe(async (status: string) => {
              if (status === 'SUBSCRIBED') {
                await channel.track({
                  online_at: new Date().toISOString(),
                  user_id: currentUser.id,
                });

                await supabase
                  .from('profiles')
                  .update({ last_seen_at: new Date().toISOString() })
                  .eq('id', currentUser.id);
              }
            });

          // 2. Check if user has completed their profile setup
          const { data: profile, error: profileError } = await supabase
            .from('profiles')
            .select('is_profile_complete')
            .eq('id', currentUser.id)
            .single();
          
          if (profileError) throw profileError;

          if (profile && !profile.is_profile_complete) {
            setActiveView('setup');
            setIsProfileComplete(false);
          } else {
            setIsProfileComplete(true);
          }
        }
      } catch (error: any) {
        console.error("Error fetching user or profile:", error.message);
        setIsProfileComplete(true); 
      }
    };

    getUser();

    return () => {
      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, []);

  const renderContent = () => {
    if (activeView === 'setup') {
      return (
        <ProfileSetup
          onComplete={() => {
            setIsProfileComplete(true);
            setActiveView('feed');
          }}
        />
      );
    }

    switch (activeView) {
      case 'feed':
        return <Feed />;
      case 'profile':
        return <Profile />;
      case 'friends':
        return (
          <FriendList
            onChat={(friend) => {
              setSelectedChatFriend(friend);
              setActiveView('chat');
            }}
          />
        );
      case 'messages':
        return <MessageRequest />;
      case 'chat':
        return (
          <ChatInterface
            friend={selectedChatFriend}
            onBack={() => setActiveView('friends')}
          />
        );
      default:
        return <Feed />;
    }
  };

  const navItemClass = (view: ActiveView) =>
    `px-3 py-2 rounded-lg cursor-pointer transition ${
      activeView === view
        ? "bg-indigo-100 text-indigo-600 font-semibold"
        : "hover:bg-gray-100 text-gray-600"
    }`;

  return (
    <div className="h-screen flex flex-col bg-gray-100">

      {/* 🔝 Header */}
      <header className="bg-white shadow-sm px-6 py-4 flex justify-between items-center">
        <h1 className="text-xl font-bold text-indigo-600">
          MatchAI
        </h1>
        <Logout />
      </header>

      <div className="flex flex-1 overflow-hidden relative">

        {/* 📌 Sidebar (Desktop) */}
        {isProfileComplete && (
          <aside className="w-64 bg-white border-r p-4 hidden md:block">
            <h3 className="text-sm font-semibold text-gray-400 mb-4">
              Navigation
            </h3>

            <ul className="space-y-2">
              <li className={navItemClass('feed')} onClick={() => setActiveView('feed')}>
                Feed
              </li>
              <li className={navItemClass('profile')} onClick={() => setActiveView('profile')}>
                Profile
              </li>
              <li className={navItemClass('friends')} onClick={() => setActiveView('friends')}>
                Friends
              </li>
              <li className={navItemClass('messages')} onClick={() => setActiveView('messages')}>
                Requests
              </li>
            </ul>
          </aside>
        )}

        {/* 📄 Main Content */}
        <main className="flex-1 p-4 md:p-8 lg:p-10 overflow-y-auto pb-24 md:pb-8 bg-slate-50/50">
          <div className="max-w-6xl mx-auto h-full">
            {isProfileComplete === null ? (
              <div className="flex flex-col items-center justify-center h-64 space-y-4">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600"></div>
                <p className="text-slate-500 font-medium animate-pulse">
                  Loading your MatchAI experience...
                </p>
              </div>
            ) : (
              <div className="bg-white rounded-[2rem] shadow-xl shadow-slate-200/60 p-6 md:p-10 min-h-full border border-slate-100 transition-all">
                {renderContent()}
              </div>
            )}
          </div>
        </main>

        {/* 📱 Bottom Navigation (Mobile) */}
        {isProfileComplete && (
          <nav className="fixed bottom-0 left-0 right-0 bg-white border-t flex justify-around p-2 md:hidden z-50">
            <button 
              onClick={() => setActiveView('feed')} 
              className={`flex flex-col items-center p-2 ${activeView === 'feed' ? 'text-indigo-600' : 'text-gray-500'}`}
            >
              <span className="text-xs">Feed</span>
            </button>
            <button 
              onClick={() => setActiveView('profile')} 
              className={`flex flex-col items-center p-2 ${activeView === 'profile' ? 'text-indigo-600' : 'text-gray-500'}`}
            >
              <span className="text-xs">Profile</span>
            </button>
            <button 
              onClick={() => setActiveView('friends')} 
              className={`flex flex-col items-center p-2 ${activeView === 'friends' ? 'text-indigo-600' : 'text-gray-500'}`}
            >
              <span className="text-xs">Friends</span>
            </button>
            <button 
              onClick={() => setActiveView('messages')} 
              className={`flex flex-col items-center p-2 ${activeView === 'messages' ? 'text-indigo-600' : 'text-gray-500'}`}
            >
              <span className="text-xs">Requests</span>
            </button>
          </nav>
        )}

      </div>
    </div>
  );
}