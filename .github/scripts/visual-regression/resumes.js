// The résumés to compare. They come from @jsonresume/schema, and the last two cover what its samples don't.
import careerChanger from '@jsonresume/schema/examples/career-changer.resume.json' with { type: 'json' }
import newGrad from '@jsonresume/schema/examples/new-grad.resume.json' with { type: 'json' }
import seniorEngineer from '@jsonresume/schema/examples/senior-engineer.resume.json' with { type: 'json' }
import sample from '@jsonresume/schema/sample.resume.json' with { type: 'json' }

const image = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="teal"/><circle cx="100" cy="100" r="60" fill="gold"/></svg>',
)}`

const [firstJob, secondJob, ...otherJobs] = seniorEngineer.work
const { name, description, url } = firstJob

export default {
  sample,
  'career-changer': careerChanger,
  'new-grad': newGrad,
  'senior-engineer': seniorEngineer,

  // A photo, custom colors, two roles at one employer and a manual page break.
  'theme-features': {
    ...seniorEngineer,
    meta: {
      themeOptions: { colors: { background: ['#fff8e7', '#1b2631'], primary: ['#b03a2e', '#f1948a'] } },
    },
    basics: { ...seniorEngineer.basics, image },
    work: [
      firstJob,
      { ...secondJob, name, description, url },
      ...otherJobs.map((job, i) => (i === 0 ? { ...job, breakBefore: true } : job)),
    ],
  },

  // Entries with hardly any fields.
  sparse: {
    basics: { name: sample.basics.name },
    work: [{ position: sample.work[0].position }],
    education: [{ institution: sample.education[0].institution }],
    awards: [{ title: sample.awards[0].title }],
    certificates: [{ name: sample.certificates[0].name }],
    publications: [{ name: sample.publications[0].name }],
    skills: [{ name: sample.skills[0].name }],
  },
}
