// The baselines, domains and sub domains of the Cyber and Operational Resilience
// Framework of the Central Bank of Kuwait, version 1.0, December 2025.
//
//   id        the key this tool saves results under
//   section   the number of the domain or sub domain in the document
//   page      where the sub domain starts in the official PDF
//   controls  how many controls the text of that sub domain holds
//
// Two domains of the operational baselines point to another baseline and have no
// controls of their own, so they carry a link instead of a rating.

const CYBER_DOMAINS = [
  {
    id: 'CR1', section: '4', name: 'Governance, Risk, and Compliance',
    subdomains: [
      { id: 'CR1.1', section: '4.1', page: 224, controls: 35, name: 'Cyber Resilience Governance and Oversight' },
      { id: 'CR1.2', section: '4.2', page: 231, controls: 20, name: 'Cybersecurity Risk Management' },
      { id: 'CR1.3', section: '4.3', page: 234, controls: 4, name: 'Compliance' },
      { id: 'CR1.4', section: '4.4', page: 235, controls: 8, name: 'Independent Audit' },
      { id: 'CR1.5', section: '4.5', page: 236, controls: 25, name: 'Workforce Management' },
    ],
  },
  {
    id: 'CR2', section: '5', name: 'Technology and Operations',
    subdomains: [
      { id: 'CR2.1', section: '5.1', page: 239, controls: 4, name: 'Security Architecture Design' },
      { id: 'CR2.2', section: '5.2', page: 240, controls: 22, name: 'Asset Management' },
      { id: 'CR2.3', section: '5.3', page: 242, controls: 17, name: 'Infrastructure and Network Security' },
      { id: 'CR2.4', section: '5.4', page: 244, controls: 26, name: 'Endpoint and Device Security' },
      { id: 'CR2.5', section: '5.5', page: 246, controls: 7, name: 'Email Security' },
      { id: 'CR2.6', section: '5.6', page: 246, controls: 35, name: 'Identity and Access Management' },
      { id: 'CR2.7', section: '5.7', page: 250, controls: 6, name: 'Cryptography' },
      { id: 'CR2.8', section: '5.8', page: 250, controls: 27, name: 'Application Security and Secure SDLC' },
      { id: 'CR2.9', section: '5.9', page: 253, controls: 9, name: 'Change and Release Management' },
      { id: 'CR2.10', section: '5.10', page: 254, controls: 6, name: 'Capacity Management' },
      { id: 'CR2.11', section: '5.11', page: 254, controls: 13, name: 'Data Protection and Privacy' },
      { id: 'CR2.12', section: '5.12', page: 257, controls: 25, name: 'Logging, Monitoring, and Security Incident Management' },
      { id: 'CR2.13', section: '5.13', page: 259, controls: 19, name: 'Cybersecurity Testing and Threat Management' },
      { id: 'CR2.14', section: '5.14', page: 261, controls: 16, name: 'Physical and Environmental Security' },
      { id: 'CR2.15', section: '5.15', page: 262, controls: 9, name: 'Cyber Threat Intelligence' },
      { id: 'CR2.16', section: '5.16', page: 263, controls: 7, name: 'Digital Risk Protection' },
    ],
  },
  {
    id: 'CR3', section: '6', name: 'Third-Party Risk Management and Supply Chain Management',
    subdomains: [
      { id: 'CR3.1', section: '6.1', page: 265, controls: 12, name: 'Third-Party Risk Management (TPRM)' },
      { id: 'CR3.2', section: '6.2', page: 266, controls: 5, name: 'Supply Chain Management' },
    ],
  },
  {
    id: 'CR4', section: '7', name: 'Emerging Technologies',
    subdomains: [
      { id: 'CR4.1', section: '7.1', page: 268, controls: 23, name: 'Advanced Technologies Security' },
      { id: 'CR4.2', section: '7.2', page: 270, controls: 11, name: 'Cloud Security' },
    ],
  },
  {
    id: 'CR5', section: '8', name: 'Payments Security',
    subdomains: [
      { id: 'CR5.1', section: '8.1', page: 273, controls: 28, name: 'Common Security Controls for Electronic Payment Systems' },
      { id: 'CR5.2', section: '8.2', page: 276, controls: 12, name: 'Electronic Payment Transaction Monitoring' },
      { id: 'CR5.3', section: '8.3', page: 278, controls: 30, name: 'Digital Banking Security' },
      { id: 'CR5.4', section: '8.4', page: 281, controls: 4, name: 'Payment Card Data Security' },
      { id: 'CR5.5', section: '8.5', page: 281, controls: 6, name: 'Security of Customer Self-Service Machines' },
      { id: 'CR5.6', section: '8.6', page: 282, controls: 3, name: 'Contactless Payment Technology Security' },
    ],
  },
  {
    id: 'CR6', section: '9', name: 'Operational Resilience',
    subdomains: [
      { id: 'CR6.1', section: '9.1', page: 283, controls: 24, name: 'Business Continuity and Disaster Recovery (BC and DR)' },
      { id: 'CR6.2', section: '9.2', page: 285, controls: 18, name: 'Cyber Crisis Management' },
    ],
  },
];

const OR_DOMAINS = [
  {
    id: 'OR1', section: '3', name: 'Governance and Oversight',
    subdomains: [
      { id: 'OR1.1', section: '3.1', page: 300, controls: 25, name: 'Operational Resilience Governance Structure and Oversight' },
      { id: 'OR1.2', section: '3.2', page: 306, controls: 8, name: 'Operational Resilience Policy and Strategy' },
      { id: 'OR1.3', section: '3.3', page: 308, controls: 3, name: 'Compliance' },
    ],
  },
  {
    id: 'OR2', section: '4', name: 'Risk and Threat Management',
    subdomains: [
      { id: 'OR2.1', section: '4.1', page: 309, controls: 4, name: 'Risk Assessment Methodology' },
      { id: 'OR2.2', section: '4.2', page: 309, controls: 4, name: 'Risk Assessment Process' },
      { id: 'OR2.3', section: '4.3', page: 310, controls: 8, name: 'Risk Treatment and Reporting' },
    ],
  },
  {
    id: 'OR3', section: '5', name: 'Business Continuity Management',
    subdomains: [
      { id: 'OR3.1', section: '5.1', page: 311, controls: 11, name: 'Business Impact Analysis (BIA)' },
      { id: 'OR3.2', section: '5.2', page: 312, controls: 9, name: 'Recovery Strategies' },
      { id: 'OR3.3', section: '5.3', page: 313, controls: 3, name: 'Business Continuity Plans (BCP)' },
    ],
  },
  {
    id: 'OR4', section: '6', name: 'Technology Resilience',
    subdomains: [
      { id: 'OR4.1', section: '6.1', page: 314, controls: 4, name: 'Service Management' },
      { id: 'OR4.2', section: '6.2', page: 314, controls: 5, name: 'Backup and Recovery Management' },
      { id: 'OR4.3', section: '6.3', page: 315, controls: 4, name: 'Technology Resilience Capabilities' },
      { id: 'OR4.4', section: '6.4', page: 315, controls: 11, name: 'Technology Recovery Plans' },
      { id: 'OR4.5', section: '6.5', page: 316, controls: 11, name: 'Cyber Recovery Plans' },
    ],
  },
  {
    id: 'OR5', section: '7', name: 'Third-Party Resilience',
    subdomains: [
      { id: 'OR5.1', name: 'Third-Party Resilience', controls: 0, linked: true, linkRef: 'the third party baselines, section 7' },
    ],
  },
  {
    id: 'OR6', section: '8', name: 'Incident and Crisis Management',
    subdomains: [
      { id: 'OR6.1', section: '8.1', page: 319, controls: 13, name: 'Incident and Crisis Management Governance and Planning' },
      { id: 'OR6.2', section: '8.2', page: 322, controls: 9, name: 'Communication and Escalation' },
    ],
  },
  {
    id: 'OR7', section: '9', name: 'Cyber Resilience',
    subdomains: [
      { id: 'OR7.1', name: 'Cyber Resilience', controls: 0, linked: true, linkRef: 'the cyber baselines, section 9' },
    ],
  },
  {
    id: 'OR8', section: '10', name: 'Testing, Training, and Continuous Improvement',
    subdomains: [
      { id: 'OR8.1', section: '10.1', page: 325, controls: 16, name: 'Training, Testing and Exercising' },
    ],
  },
];

const TPRM_DOMAINS = [
  {
    id: 'TP1', section: '3', name: 'Governance Structure and Oversight',
    subdomains: [
      { id: 'TP1.1', section: '3.1', page: 345, controls: 7, name: 'TPRM Policy and Strategy' },
      { id: 'TP1.2', section: '3.2', page: 350, controls: 3, name: 'Roles and Responsibilities' },
      { id: 'TP1.3', section: '3.3', page: 350, controls: 20, name: 'Board and Senior Management Oversight' },
      { id: 'TP1.4', section: '3.4', page: 353, controls: 4, name: 'Approvals and Periodic Reviews' },
    ],
  },
  {
    id: 'TP2', section: '4', name: 'Risk Management Framework',
    subdomains: [
      { id: 'TP2.1', section: '4.1', page: 354, controls: 5, name: 'Critical Third-Party Service Identification' },
      { id: 'TP2.2', section: '4.2', page: 354, controls: 3, name: 'Risk Identification and Assessment Methodology' },
      { id: 'TP2.3', section: '4.3', page: 355, controls: 4, name: 'Dependency Mapping to Critical Processes' },
    ],
  },
  {
    id: 'TP3', section: '5', name: 'Contractual Agreements Considerations',
    subdomains: [
      { id: 'TP3.1', section: '5.1', page: 356, controls: 1, name: 'Contractual Safeguards' },
      { id: 'TP3.2', section: '5.2', page: 356, controls: 4, name: 'Legal Binding Agreement' },
      { id: 'TP3.3', section: '5.3', page: 357, controls: 2, name: 'Regular Monitoring and Assessment' },
      { id: 'TP3.4', section: '5.4', page: 358, controls: 1, name: 'Health Safety & Environment' },
      { id: 'TP3.5', section: '5.5', page: 358, controls: 1, name: 'Financial Viability' },
      { id: 'TP3.6', section: '5.6', page: 359, controls: 5, name: 'Compliance (Geopolitics, Regulatory, Organizational, Country and Legal)' },
      { id: 'TP3.7', section: '5.7', page: 360, controls: 1, name: 'Corporate Governance' },
    ],
  },
  {
    id: 'TP4', section: '6', name: 'Risk Assessment and Monitoring',
    subdomains: [
      { id: 'TP4.1', section: '6.1', page: 361, controls: 3, name: 'Identification, Assessment, and Mitigation' },
      { id: 'TP4.2', section: '6.2', page: 361, controls: 3, name: 'Risk Classification' },
      { id: 'TP4.3', section: '6.3', page: 362, controls: 3, name: 'Ongoing Monitoring of Critical Third Parties' },
    ],
  },
  {
    id: 'TP5', section: '7', name: 'Business Continuity Management and Disaster Recovery',
    subdomains: [
      { id: 'TP5.1', section: '7.1', page: 363, controls: 1, name: 'Business Continuity Plans' },
      { id: 'TP5.2', section: '7.2', page: 363, controls: 3, name: 'Data Back up and Replication' },
      { id: 'TP5.3', section: '7.3', page: 364, controls: 5, name: 'Periodic Testing of DR Capabilities' },
      { id: 'TP5.4', section: '7.4', page: 364, controls: 2, name: 'Recovery and Restoration Procedures' },
      { id: 'TP5.5', section: '7.5', page: 365, controls: 1, name: 'Business Continuity Management & Recovery' },
    ],
  },
  {
    id: 'TP6', section: '8', name: 'Incident Management',
    subdomains: [
      { id: 'TP6.1', section: '8.1', page: 366, controls: 12, name: 'Incident Detection and Monitoring' },
      { id: 'TP6.2', section: '8.2', page: 367, controls: 9, name: 'Incident Escalation and Communication Protocols' },
      { id: 'TP6.3', section: '8.3', page: 368, controls: 10, name: 'Root Cause Analysis' },
    ],
  },
  {
    id: 'TP7', section: '9', name: 'Data Protection and Confidentiality',
    subdomains: [
      { id: 'TP7.1', section: '9.1', page: 370, controls: 12, name: 'Data Encryption and Masking' },
      { id: 'TP7.2', section: '9.2', page: 371, controls: 12, name: 'Data Retention and Disposal' },
      { id: 'TP7.3', section: '9.3', page: 372, controls: 12, name: 'Data Classification and Handling Policies' },
    ],
  },
  {
    id: 'TP8', section: '10', name: 'Sub-Contracting',
    subdomains: [
      { id: 'TP8.1', section: '10.1', page: 374, controls: 1, name: 'Disclosure of Subcontractor and Approval from Regulated Entities' },
      { id: 'TP8.2', section: '10.2', page: 374, controls: 1, name: 'Monitoring and Oversight' },
    ],
  },
  {
    id: 'TP9', section: '11', name: 'Exit Strategy',
    subdomains: [
      { id: 'TP9.1', section: '11.1', page: 375, controls: 5, name: 'Exit Strategy Planning' },
    ],
  },
  {
    id: 'TP10', section: '12', name: 'Storage of Data',
    subdomains: [
      { id: 'TP10.1', section: '12.1', page: 376, controls: 7, name: 'Data Storage Security' },
      { id: 'TP10.2', section: '12.2', page: 376, controls: 9, name: 'Storage Lifecycle Management' },
      { id: 'TP10.3', section: '12.3', page: 377, controls: 6, name: 'Data Integrity and Availability' },
    ],
  },
  {
    id: 'TP11', section: '13', name: 'Cross-Border Transaction',
    subdomains: [
      { id: 'TP11.1', section: '13.1', page: 379, controls: 5, name: 'Regulatory & Legal Compliance' },
      { id: 'TP11.2', section: '13.2', page: 379, controls: 5, name: 'Due Diligence & KYC/AML' },
      { id: 'TP11.3', section: '13.3', page: 380, controls: 4, name: 'Secure Data Transfers & Privacy' },
      { id: 'TP11.4', section: '13.4', page: 380, controls: 4, name: 'Monitoring, Reporting & Audit' },
    ],
  },
  {
    id: 'TP12', section: '14', name: 'Usage of Cloud Services',
    subdomains: [
      { id: 'TP12.1', section: '14.1', page: 381, controls: 10, name: 'Cloud Security' },
    ],
  },
  {
    id: 'TP13', section: '15', name: 'Inter-Affiliates',
    subdomains: [
      { id: 'TP13.1', section: '15.1', page: 383, controls: 2, name: 'Due Diligence and Periodic Review' },
      { id: 'TP13.2', section: '15.2', page: 383, controls: 1, name: 'Customer Consent' },
      { id: 'TP13.3', section: '15.3', page: 383, controls: 1, name: 'Foreign Affiliates' },
      { id: 'TP13.4', section: '15.4', page: 383, controls: 1, name: 'Resource Planning' },
    ],
  },
];

const MATURITY_LEVELS = [
  { level: 0, label: 'Not assessed' },
  { level: 1, label: 'Initial', description: 'Reactive and unstructured, with no formal documents and no consistent practice.' },
  { level: 2, label: 'Ad hoc', description: 'Basic practices, fragmented and inconsistent, with significant gaps.' },
  { level: 3, label: 'Baseline', description: 'Risk based, documented and kept up to date. Structured and compliant.' },
  { level: 4, label: 'Advanced', description: 'Proactive and tied to the goals of the business, with automation and continuous improvement.' },
  { level: 5, label: 'Innovative', description: 'Uses artificial intelligence, anticipates threats and works in real time. Adds to the practice of the sector.' },
];

// The questions of the risk profile. The ones with counted: false are kept in the
// profile and in the report, and do not enter the estimate of the tier.
const TIERING_DIMENSIONS = [
  { id: 'total_assets', label: 'Total assets, in millions of dinars', type: 'number', counted: true },
  { id: 'market_share', label: 'Market share, in percent', type: 'number', counted: true },
  { id: 'branches', label: 'Branches and channels', type: 'number', counted: false },
  { id: 'customers', label: 'Customers, in thousands', type: 'number', counted: true },
  { id: 'services_breadth', label: 'Services', type: 'select', counted: true, options: ['retail', 'retail_corporate', 'retail_corporate_investment', 'full_service'] },
  { id: 'is_fmi', label: 'Designated financial market infrastructure', type: 'boolean', counted: true },
  { id: 'cloud_adoption', label: 'Use of cloud', type: 'select', counted: true, options: ['none', 'low', 'medium', 'high'] },
  { id: 'ai_ml_usage', label: 'Use of artificial intelligence', type: 'select', counted: true, options: ['none', 'limited', 'moderate', 'extensive'] },
  { id: 'third_party_deps', label: 'Reliance on third parties', type: 'select', counted: true, options: ['low', 'medium', 'high'] },
  { id: 'cyber_history', label: 'Findings and incidents', type: 'select', counted: true, options: ['clean', 'minor_findings', 'material_findings', 'incidents'] },
  { id: 'cyber_workforce', label: 'Full time cybersecurity staff', type: 'number', counted: false },
];

module.exports = { CYBER_DOMAINS, OR_DOMAINS, TPRM_DOMAINS, MATURITY_LEVELS, TIERING_DIMENSIONS };
