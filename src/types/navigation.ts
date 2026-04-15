import type { NavigatorScreenParams } from '@react-navigation/native';

export type LogStackParamList = {
  SessionHistory: undefined;
  LogForm: { pending?: boolean } | undefined;
  SessionDetail: { sessionId: string };
};

export type ProfileStackParamList = {
  ProfileHome: undefined;
  Vehicles: undefined;
};

export type RootTabParamList = {
  Dash: undefined;
  Log: NavigatorScreenParams<LogStackParamList>;
  Stats: undefined;
  Profile: NavigatorScreenParams<ProfileStackParamList>;
};
