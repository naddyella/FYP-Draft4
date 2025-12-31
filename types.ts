
export enum RiskLevel {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH'
}

export enum AuthStatus {
  IDLE = 'IDLE',
  ENCRYPTING = 'ENCRYPTING',
  TRANSMITTING = 'TRANSMITTING',
  VERIFYING = 'VERIFYING',
  SUCCESS = 'SUCCESS',
  FAILED = 'FAILED'
}

export interface AuthLog {
  id: string;
  timestamp: number;
  deviceId: string;
  status: AuthStatus;
  riskLevel: RiskLevel;
  path: 'FAST' | 'FULL';
  processingTime: number; // ms
  powerConsumption: number; // relative units
  message: string;
}

export interface AsconPacket {
  deviceId: string;
  nonce: string;
  ciphertext: string;
  tag: string;
  associatedData: string;
}

export interface DeviceState {
  id: string;
  secretKey: string;
  isRegistered: boolean;
  lastUsedNonce: string | null;
}
