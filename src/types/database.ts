export type Profile = {
  id: string;
  full_name: string;
  avatar_url: string;
  major: string | null;
  university: string;
  tags: string[];
  bio: string | null;
  created_at: string;
};

export type StudyRoom = {
  id: string;
  name: string;
  description: string;
  category: 'Library' | 'Cafe' | 'Silent Room';
  max_capacity: number;
  bg_gradient: string;
  created_at: string;
};

export type ActivePresenceUser = {
  user_id: string;
  full_name: string;
  avatar_url: string;
  tags: string[];
  major: string;
  focus_goal: string;
  study_duration_minutes: number;
  joined_at: string;
  status: 'studying' | 'break' | 'idle';
};

export type StudySession = {
  id: string;
  user_id: string;
  room_id: string;
  focus_goal: string;
  duration_minutes: number;
  started_at: string;
  ended_at: string | null;
};

export type StudyLogEntry = {
  id: string;
  room_name: string;
  focus_goal: string;
  duration_minutes: number;
  exp_earned: number;
  mode: 'stopwatch' | 'pomodoro';
  completed_at: string;
};

export type Achievement = {
  code: string;
  title: string;
  description: string;
  icon: string;
  exp_reward: number;
};

export type RoomChatMessage = {
  id: string;
  sender: string;
  text: string;
  timestamp: string;
  isSystem?: boolean;
};
