# Training module file format

One file per module in `netlify/content/modules/<id>.mjs`, default-exporting a plain object:

```js
export default {
  id: "ce3",                       // unique, lowercase, matches filename prefix
  category: "ce30",                // "orientation" | "ce30"
  order: 3,                        // sort order inside its category
  title: "Mental Illness, Recovery and Resiliency",
  minutes: 180,                    // MAXIMUM credit; learners are credited actual time spent, capped at this
  frequency: "Counts toward the 30 hours every two years",   // when/how often it is required
  citation: "Minn. Stat. 245I.05, subd. 4(b)",               // legal basis
  summary: "One or two plain sentences on what the learner gets from this module.",
  objectives: ["By the end you can ...", "..."],             // 3-6 items
  sections: [                      // the lesson itself, in reading order
    { heading: "Why this matters in ARMHS", html: `<p>...</p><ul><li>...</li></ul>` }
  ],
  activities: [                    // reflection / practice prompts; learner types a response (not graded)
    { title: "Case study: Marcus", prompt: "Scenario text ... What would you do first, and why?" }
  ],
  quiz: [                          // competency check, graded on the server, 80% to pass
    { q: "Question text?", options: ["A", "B", "C", "D"], answer: 2, explain: "Why C is right." }
  ],
  sources: [ { label: "Minn. Stat. 245I.05", url: "https://www.revisor.mn.gov/statutes/cite/245I.05" } ]
};
```

Allowed HTML in `html`: p, ul, ol, li, strong, em, h4, table/thead/tbody/tr/th/td, blockquote, and
`<div class="callout">...</div>` for key rules or warnings. No scripts, no inline styles, no images.
Use template literals; escape backticks and `${` inside them.
