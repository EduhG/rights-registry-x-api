import axios from "axios";
import { FastifyInstance } from "fastify";

import { IdentityRecord } from "./identity.types";
import { IdentityRepository } from "./identity.repository";

export class IdentityService {
  constructor(private repository: IdentityRepository) {}

  async resolve(idNumber: string): Promise<IdentityRecord | null> {
    const cached = await this.repository.findByIdNumber(idNumber);

    if (cached) {
      return cached;
    }

    // await this.createRequest(idNumber);

    return null;
  }

  async refresh(idNumber: string): Promise<IdentityRecord | null> {
    // send request to iprs service to fetch identity details with callback to our service
    await this.createRequest(idNumber);
    return null;
  }

  async preload(idNumbers: string[]) {
    const uniqueIds = [...new Set(idNumbers)];
    await Promise.all(uniqueIds.map((idNumber) => this.resolve(idNumber)));
  }

  async enrichUsers<
    T extends {
      idNumber?: string;
      isIndividual?: boolean;
    },
  >(users: T[]): Promise<Array<T & Partial<IdentityRecord>>> {
    const ids = users
      .filter(
        (u): u is typeof u & { idNumber: string } =>
          u.isIndividual === true && !!u.idNumber,
      )
      .map((u) => u.idNumber);
    const uniqueIds = [...new Set(ids)];
    const identities = (
      await Promise.all(uniqueIds.map((idNumber) => this.resolve(idNumber)))
    ).filter((identity) => identity !== null);

    const lookup = new Map(identities.map((i) => [i.idNumber, i]));

    return users.map((user) => {
      const identity =
        user.isIndividual && user.idNumber
          ? lookup.get(user.idNumber)
          : undefined;

      return {
        ...user,

        gender: user.isIndividual ? identity?.gender || "" : undefined,
        officialNames: user.isIndividual
          ? identity?.officialNames || ""
          : undefined,
      };
    });
  }

  async enrichOwner(owner: any) {
    if (!owner?.idNumber) {
      return owner;
    }

    const identity = await this.resolve(owner.idNumber);

    return {
      ...owner,
      officialName: identity?.officialNames,
      gender: identity?.gender,
      dob: identity?.dob,
    };
  }

  async enrichCopyright(copyright: any) {
    const [ownerIdentity, applicantIdentity] = await Promise.all([
      copyright.ownerGovernmentId
        ? this.resolve(copyright.ownerGovernmentId)
        : null,

      copyright.applicantGovernmentId
        ? this.resolve(copyright.applicantGovernmentId)
        : null,
    ]);

    return {
      ...copyright,

      ownerIdentity,

      applicantIdentity,
    };
  }

  async createRequest(idNumber: string) {
    return axios.post(`${process.env.IPRS_BASE_URL}/api/v1.0/iprs/create`, {
      idNumber,
      idType: "NationalID",
      resultURL: process.env.IPRS_CALLBACK_URL,
    });
  }

  async checkStatus(idNumber: string) {
    const response = await axios.get(
      `${process.env.IPRS_BASE_URL}/api/v1.0/iprs/status`,
      {
        params: { idNumber },
      },
    );

    return response.data;
  }
}
