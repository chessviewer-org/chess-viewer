import {
  CONTACT_EMAIL,
  REPO_ISSUES_URL,
  REPO_URL
} from '@/config/projectLinks';

export const REPO_DISCUSSIONS_URL = `${REPO_URL}/discussions`;
export const REPO_DOCS_URL = `${REPO_URL}/tree/master/docs`;
export const REPO_LICENSE_URL = `${REPO_URL}/blob/master/LICENSE`;
export const REPO_CONTRIBUTING_URL = `${REPO_URL}/blob/master/CONTRIBUTING.md`;
export const REPO_CHANGELOG_URL = `${REPO_URL}/blob/master/CHANGELOG.md`;

export const CRYPTO_WALLETS = [
  {
    label: 'EVM (USDT / USDC / ETH)',
    address: '0x31eB555dAAC8253FF9835448bFA1542BFA969aDb'
  },
  {
    label: 'Bitcoin (BTC)',
    address: 'bc1q4equwznq5fuqhnuwx74t95m8rltnsrhp4dz3g6'
  },
  {
    label: 'TRON',
    address: 'TYhYgquToAVU5vgdsVxF6i8EPF7jQyW2nB'
  }
] as const;

export const LICENSE_NAME = 'AGPL-3.0-only';

export const TEXT_VALUES = {
  email: `[${CONTACT_EMAIL}](mailto:${CONTACT_EMAIL})`,
  issues: REPO_ISSUES_URL,
  license: LICENSE_NAME
};
