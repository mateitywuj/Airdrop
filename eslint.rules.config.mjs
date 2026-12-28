import securityRules from '@firebase/eslint-plugin-security-rules';

export default [
  {
    files: ['**/*.rules'],
    ...securityRules.configs['flat/recommended'],
  },
];
