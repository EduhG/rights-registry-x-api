export interface IdentityRecord1 {
  governmentId: string;

  // fullName: string;

  // firstName?: string;
  // middleName?: string;
  // lastName?: string;

  // gender?: string;

  // county?: string;

  // dateOfBirth?: string;

  // source: "IPRS";

  // createdAt: Date;
  // updatedAt: Date;

  idNumber: string;
  name: string;
  phoneNumber: string;
  kraPin: string;
  email: string;
  isIndividual: boolean;

  iprsChecked: boolean;
  iprs: Record<string, any>;

  firstName?: string;
  middleName?: string;
  lastName?: string;

  gender?: string;
  county?: string;
  dateOfBirth?: string;
  source: "IPRS";

  createdAt: Date;
  updatedAt: Date;
}

export interface IdentityRecord {
  idNumber: string;

  officialNames?: string;
  gender?: string;
  dob?: string;

  kra?: {
    pin?: string;
    name?: string;
    email?: string;
  };

  //   payload: Record<string, any>;

  iprsChecked: boolean;
  updatedAt: Date;
}

export interface IdentityResponse {
  governmentId: string;

  fullName?: string;

  firstName?: string;
  middleName?: string;
  lastName?: string;

  gender?: string;
  county?: string;

  dateOfBirth?: string;
}
