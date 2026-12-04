export type Role = 'ADMIN' | 'DRIVER';

export type AuthUser = {
  id: string;
  username: string;
  name: string;
  role: Role;
};

export type Stop = {
  id: string;
  name: string;
  code: string | null;
  latitude: number;
  longitude: number;
  sequence: number;
};

export type Route = {
  id: string;
  code: string;
  name: string;
  color: string;
  description: string | null;
  path: [number, number][];
  stops: Stop[];
};

export type ActiveUnit = {
  tripId: string;
  unitId: string;
  code: string;
  plate: string;
  routeId: string;
  routeName: string;
  routeColor: string;
  latitude: number;
  longitude: number;
  accuracy: number | null;
  speed: number | null;
  heading: number | null;
  lastPingAt: string;
};

export type DriverUnit = {
  id: string;
  code: string;
  plate: string;
  route: {
    id: string;
    code: string;
    name: string;
    color: string;
    path: [number, number][];
  };
};

export type Trip = {
  id: string;
  unit_id: string;
  route_id: string;
  status: 'ACTIVE' | 'ENDED';
  started_at: string;
  ended_at: string | null;
  last_lat: number | null;
  last_lng: number | null;
  last_accuracy: number | null;
  last_speed: number | null;
  last_heading: number | null;
  last_ping_at: string | null;
};

export type AdminUnit = {
  id: string;
  code: string;
  plate: string;
  isActive: boolean;
  routeId: string | null;
  routeName: string | null;
  routeCode: string | null;
  driverId: string | null;
  driverName: string | null;
};

export type AdminRoute = {
  id: string;
  code: string;
  name: string;
  color: string;
  description: string | null;
  path: [number, number][];
  isActive: boolean;
  stopCount: number;
};

export type AdminStop = {
  id: string;
  routeId: string;
  name: string;
  code: string | null;
  latitude: number;
  longitude: number;
  sequence: number;
  isActive: boolean;
};

export type DriverOption = {
  id: string;
  username: string;
  name: string;
};

export type FeedbackItem = {
  id: string;
  category: string;
  message: string;
  contact: string | null;
  status: 'NEW' | 'REVIEWED';
  createdAt: string;
};
