
export enum CafeLocation {
  CAFE_A = 'Cafe A',
  CAFE_B = 'Cafe B'
}

export enum MealType {
  BREAKFAST = 'Breakfast',
  LUNCH = 'Lunch',
  DINNER = 'Dinner',
  NONE = 'None'
}

export enum UserRole {
  ADMIN = 'admin',
  STAFF = 'staff'
}

export interface Student {
  id: string;
  fullName: string;
  idNumber: string;
  department: string;
  email: string;
  assignedCafe: CafeLocation;
  photoUrl: string;
  qrCodeData: string;
}

export interface Scan {
  id: string;
  studentId: string;
  mealType: MealType;
  scanTime: string; // ISO string
  cafeLocation: CafeLocation;
}

export interface Staff {
  id: string;
  username: string;
  role: UserRole;
}
