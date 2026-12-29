import { defineSchedule, hourly, registerWorkflows } from '@lovable.dev/workflows-sdk';
import { goldSignals } from './gold-signals';
const schedule = defineSchedule({ id: 'gold-signals-hourly', workflow: goldSignals, cadence: hourly(), timeZone: 'UTC', input: {}, overlapPolicy: 'skip' });
export default registerWorkflows({ workflows: [goldSignals], triggers: [schedule] });
