export const tool = '/tools/actor-size-card/';
export const resources = '/resources/';
export const guide = slug => '/guides/' + slug + '/';

export const groups = [
  ['Free Tools', [
    ['Actor Size Card Creator', tool, 'Build a wardrobe size card and download a PDF or PNG in your browser.', 'size card|wardrobe measurements|measurements|clothing sizes|costume fitting'],
  ]],
  ['Actor Resources', [
    ['Self-tape essentials', guide('self-tape-checklist-for-actors'), 'Check your setup, slate, recording and submission before sending your audition.', 'self-tape checklist|audition preparation|submission checklist'],
    ['Lighting and audio', guide('how-to-film-a-professional-self-tape-on-iphone'), 'Set up lighting, sound and framing for an iPhone self-tape.', 'microphone room tone filming lights'],
    ['Slating', guide('how-to-slate-for-a-self-tape'), 'Prepare a self-tape slate and follow the framing and delivery instructions.'],
    ['Submission guidance', guide('best-self-tape-app-for-actors'), 'Compare recording, review and delivery workflows for iPhone auditions.'],
    ['Industry insights', guide('how-casting-directors-evaluate-self-tapes'), 'Learn what casting directors look for in performances and submissions.'],
  ]],
  ['iT Factor App Guides', [
    ['Getting started', guide('first-day-with-itfactor'), 'Walk through the first day with iT Factor.'],
    ['ActorKit', guide('actor-kit'), 'Find and manage your actor materials in iT Factor.'],
    ['Recording', guide('camera-recording-session'), 'Record takes, use the teleprompter and capture a Picture-in-Picture slate.', 'pip slate|picture in picture|picture-in-picture|picture in picture slate'],
    ['Editing and review', guide('take-review'), 'Review, rate, trim and select your takes.'],
    ['Exporting and sharing', guide('exporting-projects'), 'Choose export quality and compression, name files and share audition materials.', 'file naming|compression|filename|file size|mp4|mov'],
    ['Size Card Creator in the app', guide('size-card-creator'), 'Use the native Size Card Creator from ActorKit, including saved profile details.', 'native size card|size card'],
    ['Actor profile', guide('actor-profile-wizard'), 'Set up your actor profile and materials.'],
    ['New project', guide('new-project-wizard'), 'Create a project with your audition details.'],
    ['Home screen', guide('home-screen'), 'Find your projects and shortcuts on Home.'],
    ['Project lobby', guide('project-lobby'), 'See the recording and delivery workflow for a project.'],
    ['Archiving projects', guide('archiving-projects'), 'Move older auditions out of your active project list.'],
    ['Backup and restore', guide('backups-and-restore'), 'Back up and restore your work using iCloud.'],
    ['App settings', guide('app-settings'), 'Find profile, recording and app preferences.'],
    ['Notifications', guide('notifications'), 'Manage project due reminders and notifications.'],
  ]],
  ['FAQ & Support', [
    ['Frequently asked questions', '/faq/', 'Find answers about recording, projects, delivery and account settings.'],
  ]],
];

export const features = [
  ['Apple Watch remote', '/#apple-watch', 'Control recording from your Apple Watch in iT Factor.', 'apple watch|watch remote|wrist control'],
  ['iT Factor Self Tape Studio', '/', 'Explore recording, review, export and ActorKit on iPhone.', 'self tape app'],
  ['Pricing', '/pricing/', 'See the current iT Factor subscription options.'],
  ['Take 23 commercial', '/videos/one-audition-one-app/', 'Watch the Take 23 self-tape commercial.'],
];
