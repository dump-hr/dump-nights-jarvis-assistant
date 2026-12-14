export enum JobInputMode {
  Text = 'text',
  Link = 'link',
}

export const JobInputModeLabels: Record<JobInputMode, string> = {
  [JobInputMode.Text]: 'Paste text',
  [JobInputMode.Link]: 'Link',
};
