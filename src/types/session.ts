export interface Session {
  id?: number;
  Date: string;
  'Start Time': string;
  'End Time': string;
  'Miles Driven': number;
  'Base Pay': number;
  Tips: number;
  'Extra Delivery Pay': number;
  Offers: number;
  Deliveries: number;
  'Gas Price': number;
  MPG: number;
}

export interface SessionFormData {
  basePay: string;
  tips: string;
  extraPay: string;
  offers: string;
  deliveries: string;
  gasPrice: string;
  mpg: string;
}
