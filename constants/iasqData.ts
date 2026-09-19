export interface IasqItem {
  id: number;
  text: string;
}

export const IASQ_ITEMS: IasqItem[] = [
  { id: 1, text: 'Does your child have poor eye contact?' },
  { id: 2, text: 'Does your child lack social smile?' },
  { id: 3, text: 'Does your child remain aloof?' },
  { id: 4, text: 'Does your child not reach out to others?' },
  { id: 5, text: 'Does your child engage in solitary and repetitive play activities?' },
  { id: 6, text: 'Does your child not maintain peer relationships?' },
  { id: 7, text: 'Is your child unable to initiate or sustain conversation with others?' },
  { id: 8, text: 'Does your child engage in stereotyped and repetitive motor mannerisms?' },
  { id: 9, text: 'Does your child show attachment to inanimate object/s?' },
  { id: 10, text: 'Does your child respond to objects/people unusually by smelling, touching or tasting?' },
];

export const IASQ_RESPONSE_OPTIONS = [
  { label: 'Yes', value: 1 },
  { label: 'No', value: 0 },
];
