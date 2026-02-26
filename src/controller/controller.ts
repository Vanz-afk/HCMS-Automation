// src/controller/controller.ts
import { flowRegistry } from './flow-registry';

export interface TestInput {
  permitType: keyof typeof flowRegistry;
  data?: Record<string, any>;
}

export class Controller {
  getFlow(input: TestInput) {
    const FlowClass = flowRegistry[input.permitType];

    if (!FlowClass) {
      throw new Error(
        `No flow registered for permit type: ${input.permitType}`
      );
    }

    return new FlowClass();
  }
}
