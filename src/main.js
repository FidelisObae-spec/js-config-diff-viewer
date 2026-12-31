import { diffConfigs } from './diff.js';

const oldText = document.getElementById('oldText');
const newText = document.getElementById('newText');
const summaryEl = document.getElementById('summary');
const errorEl = document.getElementById('error');
const table = document.getElementById('diffTable');
const body = document.getElementById('diffBody');

const SAMPLE_OLD = `hostname core-sw1
!
interface GigabitEthernet0/1
 description Uplink to branch
 switchport mode trunk
 switchport trunk allowed vlan 10,20
 spanning-tree portfast
!
ip route 10.10.0.0 255.255.0.0 192.168.1.1`;

const SAMPLE_NEW = `hostname core-sw1
!
interface GigabitEthernet0/1
 description Uplink to branch office
 switchport mode trunk
 switchport trunk allowed vlan 10,20,30
 spanning-tree portfast
!
ip route 10.10.0.0 255.255.0.0 192.168.1.254
ntp server 192.168.1.10`;

function runDiff() {
  errorEl.hidden = true;
  errorEl.textContent = '';
  try {
    const { ops, summary } = diffConfigs(oldText.value, newText.value);
    body.replaceChildren();
    for (const op of ops) {
      const row = document.createElement('tr');
      row.className = op.type === 'add' ? 'add' : op.type === 'remove' ? 'remove' : 'equal';
      const oldCell = document.createElement('td');
      oldCell.textContent = op.oldLine ?? '';
      const newCell = document.createElement('td');
      newCell.textContent = op.newLine ?? '';
      const textCell = document.createElement('td');
      textCell.textContent = (op.type === 'add' ? '+ ' : op.type === 'remove' ? '- ' : '  ') + op.text;
      row.append(oldCell, newCell, textCell);
      body.append(row);
    }
    table.hidden = ops.length === 0;
    summaryEl.textContent =
      `+${summary.added} added · −${summary.removed} removed · ${summary.unchanged} unchanged`;
  } catch (err) {
    table.hidden = true;
    summaryEl.textContent = 'Could not diff those configs.';
    errorEl.textContent = err.message;
    errorEl.hidden = false;
  }
}

document.getElementById('sampleBtn').addEventListener('click', () => {
  oldText.value = SAMPLE_OLD;
  newText.value = SAMPLE_NEW;
  runDiff();
});
document.getElementById('swapBtn').addEventListener('click', () => {
  const tmp = oldText.value;
  oldText.value = newText.value;
  newText.value = tmp;
  runDiff();
});
document.getElementById('clearBtn').addEventListener('click', () => {
  oldText.value = '';
  newText.value = '';
  runDiff();
  oldText.focus();
});
document.getElementById('diffBtn').addEventListener('click', runDiff);
oldText.addEventListener('input', runDiff);
newText.addEventListener('input', runDiff);

runDiff();
