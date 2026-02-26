// src/controller/flow-registry.ts
import { EncroachmentFlow } from '../flows/encroachment.flow';
import { BuildingLandUseFlow } from '../flows/building-land-use.flow';
import { SignFlow } from '../flows/sign.flow';

export const flowRegistry = {
  ENCROACHMENT: EncroachmentFlow,
  BUILDING_LAND_USE: BuildingLandUseFlow,
  SIGN: SignFlow,
} as const;
