import type { ComponentType } from 'react'
import type { RiskId } from '../data/risks'
import A01AccessControl from './A01AccessControl'
import A02Misconfiguration from './A02Misconfiguration'
import A03SupplyChain from './A03SupplyChain'
import A04Crypto from './A04Crypto'
import A05Injection from './A05Injection'
import A06InsecureDesign from './A06InsecureDesign'
import A07Authentication from './A07Authentication'
import A08Integrity from './A08Integrity'
import A09Logging from './A09Logging'
import A10Exceptions from './A10Exceptions'
import type { LabProps } from './types'

export const LABS: Record<RiskId, ComponentType<LabProps>> = {
  a01: A01AccessControl,
  a02: A02Misconfiguration,
  a03: A03SupplyChain,
  a04: A04Crypto,
  a05: A05Injection,
  a06: A06InsecureDesign,
  a07: A07Authentication,
  a08: A08Integrity,
  a09: A09Logging,
  a10: A10Exceptions,
}
