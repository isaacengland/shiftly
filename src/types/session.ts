export interface Vehicle {
  id: string;
  name: string;
  mpg: number;
}

export interface SessionLog {
  id: string;
  date: string;
  startTime: number;
  endTime: number;
  miles: number;
  basePay: number;
  tips: number;
  extraPay: number;
  offers: number;
  deliveries: number;
  gasPrice: number;
  vehicleId: string;
}

export interface PendingSession {
  date: string;
  startTime: number;
  endTime: number;
  miles: number;
  gasPrice: number;
}
