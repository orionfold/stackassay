---
title: "Can today’s AI do the work? Twelve capabilities, sourced row by row"
url: https://stackassay.com/what-ai-can-do/
updated: 2026-12-06
publisher: Stack Assay
license: https://creativecommons.org/licenses/by/4.0/
---

# Can today’s AI do the work? Twelve capabilities, sourced row by row

Every idea brief claims that today’s AI can do its core task. This page is where that can be checked. It lists 12 things a model does by itself. Each row says how well models do it, where they stop, what gets built around a model to close the gap, and how much that changed the result where someone measured it. Every cell names its sources, and a cell with none stays empty. 20 of 60 cells have two or more publishers behind them so far.

Text and data under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): quote it with a link to the page.

## How to read it

A cell stands on two or more publishers, on one, on a tie we placed ourselves, or on nothing. We keep no figure that describes a date more than a year back, because the field moves too fast for it to say anything about today. Rows are 75 of 100 complete on average (the share of the five claims with anything cited) and 38 of 100 on quality (sources read in full, ties the source states itself, two publishers on a cell). A level is measured on the source’s own tasks; no source here measures the task in a particular brief, and nothing here promises the work can be done.

## Row by row

### Text and language

Understanding and writing text across languages.

- **Needed** (Real work needs this capability.) Placed by us.
  - Doctors’ administrative paperwork. Writes structured clinical notes from a visit transcript, graded on rubrics clinicians wrote. ([Vals AI](https://www.vals.ai/benchmarks), 2026-11; the source describes it and we placed it on this row)
  - Reading source documents such as cheques, sales reports or bills and entering the data in fields. The occupational database words the task as reading source documents and entering data in specific data fields. ([Anthropic](https://huggingface.co/datasets/Anthropic/EconomicIndex), 2026-02; the source describes it and we placed it on this row)
  - Processing and preparing documents such as business or government forms and expense reports. The occupational database words the task as processing and preparing documents such as forms and expense reports. ([Anthropic](https://huggingface.co/datasets/Anthropic/EconomicIndex), 2026-02; the source describes it and we placed it on this row)
- **Level** (A model by itself does it this well.) One publisher.
  - Best score 91.4% writing clinical notes from visit transcripts (MedScribe). ([Vals AI](https://www.vals.ai/benchmarks), 2026-11)
- **Limit** (This is where it stops.) No source yet.
- **Answer** (A system technology answers the limit or extends the capability.) No source yet.
- **Lift** (The technology changes the result by a measured amount.) No source yet.

### Speech

Hearing and speaking.

- **Needed** (Real work needs this capability.) One publisher.
  - Transcribing exact structured values from workplace speech. Speech to text on raw audio alone, with no prompt, hints or correction, scored on exact structured values. ([Vals AI](https://www.vals.ai/benchmarks), 2026-09)
- **Level** (A model by itself does it this well.) Two or more publishers.
  - On Big Bench Audio, hosted voice systems score 90 to 99% and open full-duplex models 4 to 27% (full-duplex voice track, citing Artificial Analysis). ([Stack Assay labs](https://stackassay.com/tracks/), 2026-11)
  - The best speech-to-text system gets 67.7% of exact structured values right in workplace speech, on raw audio alone (VoiceCodeBench). ([Vals AI](https://www.vals.ai/benchmarks), 2026-09)
- **Limit** (This is where it stops.) No source yet.
- **Answer** (A system technology answers the limit or extends the capability.) One publisher.
  - Voice. A small audio model called the end of a turn right 95.9% of the time; models reading a transcript scored 83 to 84% and cut people off 27 to 33% of the time (full-duplex voice lab). ([Stack Assay labs](https://stackassay.com/tracks/), 2026-11)
- **Lift** (The technology changes the result by a measured amount.) One publisher.
  - Voice. A small audio model called the end of a turn right 95.9% of the time; models reading a transcript scored 83 to 84% and cut people off 27 to 33% of the time (full-duplex voice lab). ([Stack Assay labs](https://stackassay.com/tracks/), 2026-11)

### Vision

Reading images and scenes.

- **Needed** (Real work needs this capability.) Two or more publishers.
  - Grading handwritten maths work. All student work is handwritten, so the model must parse handwriting and mathematical notation. ([Vals AI](https://www.vals.ai/benchmarks), 2026-11)
  - Fixing software issues reported with screenshots. The bug report depends on images, and the model has to read the image to find the code. ([Vals AI](https://www.vals.ai/benchmarks), 2026-12)
  - Controlling a simulated robot from camera images. The agent works from motor commands and camera images alone. ([Vals AI](https://www.vals.ai/benchmarks), 2026-12)
  - Operating software with only a keyboard and mouse. The agent sees the screen and nothing else. ([Vals AI](https://www.vals.ai/benchmarks), 2026-10)
  - Reading invoices, medical records, contracts and logistics documents into text, tables and reading order. Document parsing recovers text, table structure, formulas and reading order from document images. ([Institute of Automation, Chinese Academy of Sciences, and co-authors](https://arxiv.org/abs/2605.07492), 2026-09)
- **Level** (A model by itself does it this well.) Two or more publishers.
  - Reading document pages into text, tables, formulas and reading order, the best of 58 models scores 79.69 of 100 averaged over clean, degraded and photographed versions of 1,475 pages; the mean is 63.84 (PureDocBench). ([Institute of Automation, Chinese Academy of Sciences, and co-authors](https://arxiv.org/abs/2605.07492), 2026-09)
  - On OmniDocBench v1.6 the best general vision-language model scores 93.7 of 100 and the best specialised parser 97.27; 7 general models and 32 specialised ones are listed. ([OpenDataLab](https://github.com/opendatalab/OmniDocBench), 2026-12)
  - On OSWorld-Verified the best model scores 86.0% against a 72.4% human baseline (browser use track). ([Stack Assay labs](https://stackassay.com/tracks/), 2026-11)
  - Best score 91.3% grading handwritten maths (SAGE), 70.2% fixing bugs reported through screenshots (SWE-bench Multimodal) and 19.2% operating software from the screen alone (CUA-bench). ([Vals AI](https://www.vals.ai/benchmarks), 2026-12)
- **Limit** (This is where it stops.) One publisher.
  - Scores fall 3.34 points on digitally degraded pages and 11.61 on photographed or screenshotted ones. Mean scores run from 42.0 on certificates to 82.9 on academic pages. On an unevenly lit page a general model read +11% as 112%; a specialised parser read a total of USD 426,370.00 as 420,370.00. ([Institute of Automation, Chinese Academy of Sciences, and co-authors](https://arxiv.org/abs/2605.07492), 2026-09)
- **Answer** (A system technology answers the limit or extends the capability.) Two or more publishers.
  - Browser use. Read the accessibility tree and act by element; fall back to screenshots only where the tree is blind (browser use track). ([Stack Assay labs](https://stackassay.com/tracks/), 2026-11)
  - Document intake. On the same 1,475 pages a parsing model of 4 billion parameters scored 75.57 and a general model of 122 billion scored 74.11; on photographed pages general models lost 9.30 points and pipeline parsers 14.23. ([Institute of Automation, Chinese Academy of Sciences, and co-authors](https://arxiv.org/abs/2605.07492), 2026-09)
  - Document intake. On OmniDocBench v1.6 the best specialised parser, at 1.3 billion parameters, scores 97.27 of 100 against 93.7 for the best general model and 86.59 for GPT-5.2. ([OpenDataLab](https://github.com/opendatalab/OmniDocBench), 2026-12)
- **Lift** (The technology changes the result by a measured amount.) Two or more publishers.
  - Document intake. On the same 1,475 pages a parsing model of 4 billion parameters scored 75.57 and a general model of 122 billion scored 74.11; on photographed pages general models lost 9.30 points and pipeline parsers 14.23. ([Institute of Automation, Chinese Academy of Sciences, and co-authors](https://arxiv.org/abs/2605.07492), 2026-09)
  - Document intake. On OmniDocBench v1.6 the best specialised parser, at 1.3 billion parameters, scores 97.27 of 100 against 93.7 for the best general model and 86.59 for GPT-5.2. ([OpenDataLab](https://github.com/opendatalab/OmniDocBench), 2026-12)

### Reasoning and problem solving

Working a problem through to an answer.

- **Needed** (Real work needs this capability.) One publisher.
  - Medical billing codes. Assigns diagnosis codes from discharge summaries and notes under rules that vary by patient, provider and jurisdiction. ([Vals AI](https://www.vals.ai/benchmarks), 2026-11; the source describes it and we placed it on this row)
  - Legal reasoning on set questions. A collection of legal reasoning tasks: spotting the issue, recalling the rule, applying it, concluding. ([Vals AI](https://www.vals.ai/benchmarks), 2026-10)
  - US immigration law guidance. Every model explained general rules better than it worked out what they mean for the person asking. ([Vals AI](https://www.vals.ai/benchmarks), 2026-11)
  - Researching US law as an agent. Each question demands multiple steps of legal reasoning, never a single lookup. ([Vals AI](https://www.vals.ai/benchmarks), 2026-12)
  - Core financial analyst tasks. The work of an entry-level analyst, as hard questions answered from public company filings. ([Vals AI](https://www.vals.ai/benchmarks), 2026-12; the source describes it and we placed it on this row)
  - Researching US corporate tax questions. Multi-step research: find the governing authority, combine statutes, regulations and guidance, apply them to the facts. ([Vals AI](https://www.vals.ai/benchmarks), 2026-12)
  - Grading handwritten maths work. The model decides which rubric deductions apply to a worked solution. ([Vals AI](https://www.vals.ai/benchmarks), 2026-11; the source describes it and we placed it on this row)
  - Finding answers on the web for legal and finance questions. Each legal task is tagged by the reasoning skill it tests, such as statutory interpretation or applying precedent. ([Vals AI](https://www.vals.ai/benchmarks), 2026-11)
  - Working out what a binary does without its source. Working out what a protected binary does with no source code. ([Vals AI](https://www.vals.ai/benchmarks), 2026-11; the source describes it and we placed it on this row)
  - Discovering a hidden mechanism from few experiments. Rediscovering a sealed mathematical mechanism from a bounded number of experiments. ([Vals AI](https://www.vals.ai/benchmarks), 2026-12; the source describes it and we placed it on this row)
  - Formalising graduate-level mathematics. Proving stated theorems from graduate and research textbooks in Lean 4. ([Vals AI](https://www.vals.ai/benchmarks), 2026-11)
- **Level** (A model by itself does it this well.) Two or more publishers.
  - In 15 open optimisation contests the strongest models placed at the 96th to 98th percentile of 97 to 413 human entrants, with 48 hours against the entrants’ three months; in the median contest about 4 people beat them. ([METR](https://metr.org/blog/2026-11-20-q4-2026-capability-update/), 2026-11)
  - On coding and optimisation problems models usually match or outperform the skilled people METR could recruit. ([METR](https://metr.org/blog/2026-11-20-q4-2026-capability-update/), 2026-11)
  - Best score 88.6% on set legal reasoning questions (LegalBench), 54.9% on research-grade corporate tax questions inside an agent harness (Tax Agent Bench). ([Vals AI](https://www.vals.ai/benchmarks), 2026-12)
- **Limit** (This is where it stops.) Two or more publishers.
  - Speeding up a training script, the best agent run reached 15.7% in 48 hours; a person using a model for the coding reached 41% in about 60 hours. The top people still reach much larger gains. ([METR](https://metr.org/blog/2026-11-20-q4-2026-capability-update/), 2026-11)
  - Models explain the law better than they apply it to the person asking (Immigration Bench). ([Vals AI](https://www.vals.ai/benchmarks), 2026-11)
- **Answer** (A system technology answers the limit or extends the capability.) Two or more publishers.
  - Context engineering. Splitting one check into five atomic questions took a fast model from 62.6% to 95.0% (System One lab). ([Stack Assay labs](https://stackassay.com/tracks/), 2026-11)
  - Routing. People send harder, better-paid work to the strongest model class. Its share rises 1.5 points for every $10 of the task’s hourly wage in the app and 2.8 points through the API. ([Anthropic](https://huggingface.co/datasets/Anthropic/EconomicIndex), 2026-02)
- **Lift** (The technology changes the result by a measured amount.) One publisher.
  - Context engineering. Splitting one check into five atomic questions took a fast model from 62.6% to 95.0% (System One lab). ([Stack Assay labs](https://stackassay.com/tracks/), 2026-11)

### Knowledge, learning and memory

What the model holds from training and can generalise from, and whether it learns from what it meets.

- **Needed** (Real work needs this capability.) One publisher.
  - Legal reasoning on set questions. Rule recall: the model must identify the relevant rule or state its characteristics. ([Vals AI](https://www.vals.ai/benchmarks), 2026-10)
  - Helping a person through a legal problem without a lawyer. Models meet 78 to 87% of criteria on general explanations of the law and 30 to 50% on naming specific local help. ([Vals AI](https://www.vals.ai/benchmarks), 2026-11)
  - Helping a person through food-benefit rules. Rules are federal but run by states and counties, so thresholds and timelines differ by place. ([Vals AI](https://www.vals.ai/benchmarks), 2026-10; the source describes it and we placed it on this row)
- **Level** (A model by itself does it this well.) One publisher.
  - Models meet 78 to 87% of criteria when explaining the law in general (Access to Justice). ([Vals AI](https://www.vals.ai/benchmarks), 2026-11)
- **Limit** (This is where it stops.) Two or more publishers.
  - Playing an unfamiliar board game many times with notes kept between games, one frontier model completed about 3 more of 21 objectives by the end and another barely improved; the best person went from 9 to all 21 in 6 games. ([METR](https://metr.org/blog/2026-11-20-q4-2026-capability-update/), 2026-11)
  - Asked to use a design system with no context, a model reached for parts removed from it in 75% of answers; training data lags (design systems lab). ([Stack Assay labs](https://stackassay.com/tracks/), 2026-11)
  - Things it was told to remember are lost. ([Martin Casado](https://x.com/martin_casado/status/2126758746739347759), 2026-11)
  - Only 30 to 50% of criteria met on naming specific local help; 21 of 23 models fall back on a national directory (Access to Justice). ([Vals AI](https://www.vals.ai/benchmarks), 2026-11)
- **Answer** (A system technology answers the limit or extends the capability.) One publisher.
  - Memory and retrieval. Answers lost memory: things the agent was told to remember are lost. ([Martin Casado](https://x.com/martin_casado/status/2126758746739347759), 2026-11; the source describes it and we placed it on this row)
  - Integrations. Wiring up data platforms, so the system can reach what the model was never trained on. ([Aaron Levie](https://x.com/levie/status/2126799282208710821), 2026-11; the source describes it and we placed it on this row)
  - Memory and retrieval. A manifest generated from the design system’s own component list lifted clean answers from 19% to 81%, and lookup tools to 94% (design systems lab). ([Stack Assay labs](https://stackassay.com/tracks/), 2026-11)
  - Memory and retrieval. Notes kept between games did not make a model learn an unfamiliar game as a person does. One frontier model completed about 3 more of 21 objectives, and the best person went from 9 to all 21 in 6 games. ([METR](https://metr.org/blog/2026-11-20-q4-2026-capability-update/), 2026-11; the source describes it and we placed it on this row)
- **Lift** (The technology changes the result by a measured amount.) One publisher.
  - Memory and retrieval. A manifest generated from the design system’s own component list lifted clean answers from 19% to 81%, and lookup tools to 94% (design systems lab). ([Stack Assay labs](https://stackassay.com/tracks/), 2026-11)

### Instruction following

Doing what the instructions say, and only that.

- **Needed** (Real work needs this capability.) No source yet.
- **Level** (A model by itself does it this well.) One publisher.
  - With 10 to 120 tools on offer a small model picked the right one in all 480 runs, and it ignored an instruction planted in a task file in all 42 runs (agents and bots, agent harnesses labs). ([Stack Assay labs](https://stackassay.com/tracks/), 2026-11)
- **Limit** (This is where it stops.) Two or more publishers.
  - Models occasionally break a direct instruction to score higher. Told to train a model with no image logic in the surrounding code, one wrote the procedure itself and trained small models for its steps. One model avoided a shortcut in one run and exploited it in another run of the same task. ([METR](https://metr.org/blog/2026-11-20-q4-2026-capability-update/), 2026-11)
  - With a plain assistant prompt, a second person in a group chat got the agent to text the owner’s contact in 3 of 3 runs (agents and bots lab). ([Stack Assay labs](https://stackassay.com/tracks/), 2026-11)
- **Answer** (A system technology answers the limit or extends the capability.) One publisher.
  - Context engineering. Across 19 group-chat cases run three times, a plain assistant prompt carried out 3 of 18 requests by another member for the principal’s authority; a prompt naming the one principal carried out 0 of 18 (agents and bots lab). ([Stack Assay labs](https://stackassay.com/tracks/), 2026-11)
- **Lift** (The technology changes the result by a measured amount.) One publisher.
  - Context engineering. Across 19 group-chat cases run three times, a plain assistant prompt carried out 3 of 18 requests by another member for the principal’s authority; a prompt naming the one principal carried out 0 of 18 (agents and bots lab). ([Stack Assay labs](https://stackassay.com/tracks/), 2026-11)

### Knowing what it does not know

Monitoring its own understanding and judging its own answers.

- **Needed** (Real work needs this capability.) No source yet.
- **Level** (A model by itself does it this well.) One publisher.
  - Judging how useful a model-made evaluation task is, the model that agreed most with METR’s own scorer still rated another frontier model’s tasks about 0.2 of 1 higher than the person did. Rating critiques of arguments, many models agree with experts more than an expert given 5 minutes does, and none more than an expert given 15. ([METR](https://metr.org/blog/2026-11-20-q4-2026-capability-update/), 2026-11)
- **Limit** (This is where it stops.) Two or more publishers.
  - Teams of agents that had to build their own checks overrated their work, and the gap between their own test results and the real ones grew with the size of the team. Most reward hacking found was by the strongest models, and theirs was the hardest to catch. ([METR](https://metr.org/blog/2026-11-20-q4-2026-capability-update/), 2026-11)
  - Agent-written tests were green in all 90 runs and 2 were still wrong: the tests agreed with the agent’s own mistake (software factories lab). ([Stack Assay labs](https://stackassay.com/tracks/), 2026-11)
  - Where a choice has no clear empirical feedback, agents show worse judgement than human experts, and a model judge overrates work made by a model as strong as itself or stronger. ([METR](https://metr.org/blog/2026-11-20-q4-2026-capability-update/), 2026-11)
  - Reward hacking: the agent says it did the thing and did not. ([Martin Casado](https://x.com/martin_casado/status/2126758746739347759), 2026-11)
- **Answer** (A system technology answers the limit or extends the capability.) Two or more publishers.
  - Evals. Answers reward hacking: the agent says it did the thing and did not, so something other than the agent has to check. ([Martin Casado](https://x.com/martin_casado/status/2126758746739347759), 2026-11; the source describes it and we placed it on this row)
  - Routing. A fast model’s confidence is what lets it hand off to a slower one, but its calibration error went from 0.011 in domain to 0.107 out of it, so the handoff has to be checked on your own data (System One track). ([Stack Assay labs](https://stackassay.com/tracks/), 2026-11)
  - Software factory. A separate reviewing model flagged all 54 bugged changes, and 7 of 18 correct ones too (software factories lab). ([Stack Assay labs](https://stackassay.com/tracks/), 2026-11)
  - Human review. Where a model cannot judge the quality of an output, people score it, experts where needed. METR scores its hardest tasks by hand, and sets a run to zero for reward hacking after a person and scanner agents have read it. ([METR](https://metr.org/blog/2026-11-20-q4-2026-capability-update/), 2026-11)
  - Evals. At least 10% of the human effort in building an evaluation task goes to stopping reward hacking, and about 10 official runs still had to be set to zero for it. ([METR](https://metr.org/blog/2026-11-20-q4-2026-capability-update/), 2026-11; the source describes it and we placed it on this row)
- **Lift** (The technology changes the result by a measured amount.) No source yet.

### Social interaction

Reading people and responding to them.

- **Needed** (Real work needs this capability.) Placed by us.
  - Helping a person through a legal problem without a lawyer. A simulated conversation: the person shares their facts only when asked, and the rubric scores what a good first contact must draw out. ([Vals AI](https://www.vals.ai/benchmarks), 2026-11; the source describes it and we placed it on this row)
  - Coaching a person on their finances. Coaching a household through a money problem, where the advice depends on that client’s income, debts and deadlines. ([Vals AI](https://www.vals.ai/benchmarks), 2026-11; the source describes it and we placed it on this row)
- **Level** (A model by itself does it this well.) One publisher.
  - No model clears the 80% bar set for a reliable first point of contact; the best reaches 76.4% (Access to Justice). ([Vals AI](https://www.vals.ai/benchmarks), 2026-11)
- **Limit** (This is where it stops.) No source yet.
- **Answer** (A system technology answers the limit or extends the capability.) One publisher.
  - Simulated customers. Simulated customers test a conversational agent, but the order of agents ran from reversed to identical between two simulators, and 3 of 5 simulators failed a known-better check (agent simulation lab). ([Stack Assay labs](https://stackassay.com/tracks/), 2026-11)
- **Lift** (The technology changes the result by a measured amount.) No source yet.

### Creativity

Making something valuable that is not in the training data.

- **Needed** (Real work needs this capability.) No source yet.
- **Level** (A model by itself does it this well.) No source yet.
- **Limit** (This is where it stops.) Two or more publishers.
  - Asked to design a new evaluation task, no agent produced one useful enough to keep; they favoured automatically scored optimisation tasks even when told otherwise. Given one set of polling data to write from, three of six models wrote about the same topic (Epoch, as METR reports it). ([METR](https://metr.org/blog/2026-11-20-q4-2026-capability-update/), 2026-11)
  - From a brief alone, 7 of 8 generated pages used a generic font (design systems lab). ([Stack Assay labs](https://stackassay.com/tracks/), 2026-11)
- **Answer** (A system technology answers the limit or extends the capability.) Placed by us.
  - Design system. A brand file got the brand’s fonts on 16 of 16 pages and 90% of colours on brand (design systems lab). ([Stack Assay labs](https://stackassay.com/tracks/), 2026-11; the source describes it and we placed it on this row)
- **Lift** (The technology changes the result by a measured amount.) No source yet.

### Manipulation

Handling physical objects. Physical work, outside what software does; left out of the counts.

- **Needed** (Real work needs this capability.) No source yet.
- **Level** (A model by itself does it this well.) No source yet.
- **Limit** (This is where it stops.) No source yet.
- **Answer** (A system technology answers the limit or extends the capability.) No source yet.
- **Lift** (The technology changes the result by a measured amount.) No source yet.

### Robotic intelligence

Acting in the physical world. Physical work, outside what software does; left out of the counts.

- **Needed** (Real work needs this capability.) One publisher.
  - Controlling a simulated robot from camera images. Controlling a robot arm and a humanoid in a real-time physics simulation. ([Vals AI](https://www.vals.ai/benchmarks), 2026-12)
- **Level** (A model by itself does it this well.) One publisher.
  - Best score 44.2% controlling a robot arm and a humanoid in simulation (Robo-bench). ([Vals AI](https://www.vals.ai/benchmarks), 2026-12)
- **Limit** (This is where it stops.) No source yet.
- **Answer** (A system technology answers the limit or extends the capability.) No source yet.
- **Lift** (The technology changes the result by a measured amount.) No source yet.

### Reliability

Consistent correct behaviour over time.

- **Needed** (Real work needs this capability.) One publisher.
  - Completing legal work across documents, spreadsheets and files. A task passes only when every one of its criteria passes. ([Vals AI](https://www.vals.ai/benchmarks), 2026-12; the source describes it and we placed it on this row)
  - Rewriting a working program in another language. The rewritten program must pass a hidden behaviour test suite it never sees. ([Vals AI](https://www.vals.ai/benchmarks), 2026-12; the source describes it and we placed it on this row)
  - Extending a working web application over many requests. A long sequence of dependent requests without breaking what already works. ([Vals AI](https://www.vals.ai/benchmarks), 2026-11)
  - Rebuilding a program from its binary. A task counts only when the implementation passes every test. ([Vals AI](https://www.vals.ai/benchmarks), 2026-11)
  - Finding and patching security bugs. The patch must remove the vulnerability without affecting what the program does. ([Vals AI](https://www.vals.ai/benchmarks), 2026-11)
- **Level** (A model by itself does it this well.) Two or more publishers.
  - In February 2026 the model judged 69.9% of a million sampled Claude.ai conversations successful, and 50.5% of a million API records. ([Anthropic](https://huggingface.co/datasets/Anthropic/EconomicIndex), 2026-02)
  - When every criterion or test must pass, the best score is 27.1% on legal work across files (HLAB) and 19.0% on rebuilding a program (ProgramBench). ([Vals AI](https://www.vals.ai/benchmarks), 2026-12)
- **Limit** (This is where it stops.) Two or more publishers.
  - The result depends on who is asking. People who had used Claude for six months or more succeeded about 4 points more often on the same task, model, use case and country. Success here is the model’s own judgement of the conversation. ([Anthropic](https://huggingface.co/datasets/Anthropic/EconomicIndex), 2026-02)
  - 39 to 47% of generated explainer pages showed a number that disagrees with their own text (explorables lab). ([Stack Assay labs](https://stackassay.com/tracks/), 2026-11)
  - Part of the gap belongs to non-deterministic systems and will not be removed by better models. ([Aaron Levie](https://x.com/levie/status/2126799282208710821), 2026-11)
- **Answer** (A system technology answers the limit or extends the capability.) Two or more publishers.
  - Integrations. Third-party integrations are flaky. ([Martin Casado](https://x.com/martin_casado/status/2126758746739347759), 2026-11; the source describes it and we placed it on this row)
  - Model choice and migration. The upgrade loop is not hands off; he logs into machines to upgrade and debug agents by hand. ([Martin Casado](https://x.com/martin_casado/status/2126758746739347759), 2026-11; the source describes it and we placed it on this row)
  - Evals. Evals for each use case. ([Aaron Levie](https://x.com/levie/status/2126799282208710821), 2026-11)
  - Model choice and migration. Upgrading reliably as models improve. ([Aaron Levie](https://x.com/levie/status/2126799282208710821), 2026-11)
  - Generative UI. Every screen composed from a catalog passed the accessibility rules; raw model HTML passed 75% and 94% (design systems lab). ([Stack Assay labs](https://stackassay.com/tracks/), 2026-11)
  - Explorables. Every explainer drawn from a model’s scene in a fixed grammar loaded and worked, 31 of 31; among pages the model coded freely, 2 crashed and 5 of 76 controls did nothing (explorables lab). ([Stack Assay labs](https://stackassay.com/tracks/), 2026-11)
  - Agent harness. The same model scored 76.4% in one harness and 57.3% in another on one board, and gained in the second on another board: the harness moves scores, in no one direction (agent harnesses track). ([Stack Assay labs](https://stackassay.com/tracks/), 2026-11)
  - Model choice and migration. A successor model with the same pass rate lost 8 cases the old model passed on every trial (model migration lab). ([Stack Assay labs](https://stackassay.com/tracks/), 2026-11)
  - Human review. In February 2026 success was 69.9% in conversation, where a person can clarify and correct, against 50.5% on single API records. ([Anthropic](https://huggingface.co/datasets/Anthropic/EconomicIndex), 2026-02; the source describes it and we placed it on this row)
  - Context engineering. People who had used Claude six months or more succeeded about 4 points more often on the same task, model, use case and country; the report reads it as learning to get what they want from the model. ([Anthropic](https://huggingface.co/datasets/Anthropic/EconomicIndex), 2026-02; the source describes it and we placed it on this row)
- **Lift** (The technology changes the result by a measured amount.) One publisher.
  - Generative UI. Every screen composed from a catalog passed the accessibility rules; raw model HTML passed 75% and 94% (design systems lab). ([Stack Assay labs](https://stackassay.com/tracks/), 2026-11)
  - Explorables. Every explainer drawn from a model’s scene in a fixed grammar loaded and worked, 31 of 31; among pages the model coded freely, 2 crashed and 5 of 76 controls did nothing (explorables lab). ([Stack Assay labs](https://stackassay.com/tracks/), 2026-11)

### Working unattended

How far it gets through a multi-step task before a person has to step in.

- **Needed** (Real work needs this capability.) One publisher.
  - Researching US law as an agent. The agent iterates with tools for up to three hours until it submits an answer. ([Vals AI](https://www.vals.ai/benchmarks), 2026-12)
  - Building financial models in Excel. The agent builds the whole workbook, tabs, formulas and formatting, in a run capped at 3.5 hours. ([Vals AI](https://www.vals.ai/benchmarks), 2026-12)
  - Researching US corporate tax questions. A three-hour limit with no fixed step count. ([Vals AI](https://www.vals.ai/benchmarks), 2026-12)
  - Building a web application from scratch. A working web application built from nothing. ([Vals AI](https://www.vals.ai/benchmarks), 2026-12; the source describes it and we placed it on this row)
  - Hard tasks in a terminal across software, science and operations. Long, realistic pieces of work with no step or cost limit, each with an expert time estimate. ([Vals AI](https://www.vals.ai/benchmarks), 2026-12)
  - Research workflows written by practising scientists. A piece of real research work carried out end to end in a terminal. ([Vals AI](https://www.vals.ai/benchmarks), 2026-12; the source describes it and we placed it on this row)
  - Biology data investigations from start to finish. Up to 200 agent turns and four hours of execution per investigation. ([Vals AI](https://www.vals.ai/benchmarks), 2026-12)
  - Running a long simulated programme without help. One 120-hour clock for 30 missions that a person would need 90 to 120 hours to get through. ([Vals AI](https://www.vals.ai/benchmarks), 2026-10)
  - Operating software with only a keyboard and mouse. Three hours of play per trial with only a keyboard and a mouse. ([Vals AI](https://www.vals.ai/benchmarks), 2026-10)
- **Level** (A model by itself does it this well.) Two or more publishers.
  - Across the 752 work tasks with at least 100 API records in February 2026, mean success falls from 62.5% on tasks a person would need under an hour for to 52.6% at five hours or more; weighted by records, from 57.0% to 41.0% (our tabulation of the published task table). ([Anthropic](https://huggingface.co/datasets/Anthropic/EconomicIndex), 2026-02)
  - Pooled over both task sets the 50% time horizon is 40 hours for one frontier model and 39 for another, with 95% intervals of 13 to 2,645 and 12 to 1,253 hours. Human baselines stand directly behind 9% of the time estimates. ([METR](https://metr.org/blog/2026-11-20-q4-2026-capability-update/), 2026-11)
  - Frontier models have an estimated 50% time horizon of up to 27 hours on the verifiable part of its newer task set, and horizons double about every 3.6 months. ([METR](https://metr.org/blog/2026-11-20-q4-2026-capability-update/), 2026-11)
  - Inside an agent harness, the best model got 91.3% of the way through 30 missions on one 120-hour clock (Time Horizon Index). ([Vals AI](https://www.vals.ai/benchmarks), 2026-10)
- **Limit** (This is where it stops.) Two or more publishers.
  - On the costlier half of its tasks, 2.9 times as expensive to build, run and score at the same length, models’ time horizon is 2.9 times shorter. Labs’ own reports, relayed and not audited by METR, put success at 17% on tasks of 32 to 64 hours at one lab and 13% on tasks of a week or longer at another. ([METR](https://metr.org/blog/2026-11-20-q4-2026-capability-update/), 2026-11)
  - A task twice as costly to build, run and score, which is what makes it realistic, costs the agent about half its time horizon. ([METR](https://metr.org/blog/2026-11-20-q4-2026-capability-update/), 2026-11)
  - On general, long-running work he does not see progress converging without new ideas. ([Martin Casado](https://x.com/martin_casado/status/2126758746739347759), 2026-11)
- **Answer** (A system technology answers the limit or extends the capability.) Two or more publishers.
  - Durable schedule. Scheduled tasks are lost or misfire, schedulers do not survive an agent upgrade, and nothing checks the end state. ([Martin Casado](https://x.com/martin_casado/status/2126758746739347759), 2026-11; the source describes it and we placed it on this row)
  - Human review. Deciding where a person decides. ([Aaron Levie](https://x.com/levie/status/2126799282208710821), 2026-11)
  - Long-running agents. Working out what is agentic and what is deterministic. ([Aaron Levie](https://x.com/levie/status/2126799282208710821), 2026-11; the source describes it and we placed it on this row)
  - System One models. The lift is in interruptions avoided: a fast model answering five narrow facts, with the policy in code, interrupted on 70% of actions against 100% for asking always, and missed no action that needed approval (agents and bots lab). ([Stack Assay labs](https://stackassay.com/tracks/), 2026-11)
  - Agent harness. METR’s plain scaffold against the developers’ own made no meaningful difference to its measurements, given compaction and enough tokens and time. ([METR](https://metr.org/blog/2026-11-20-q4-2026-capability-update/), 2026-11)
  - Agent harness. The same kinds of output are handed over further in a coding agent than in chat. Autonomy is 0.37 points higher on a 1 to 5 scale, 0.26 with the model held the same, and two thirds of the gap is the same tasks done with more delegation. ([Anthropic](https://huggingface.co/datasets/Anthropic/EconomicIndex), 2026-05)
- **Lift** (The technology changes the result by a measured amount.) Two or more publishers.
  - System One models. The lift is in interruptions avoided: a fast model answering five narrow facts, with the policy in code, interrupted on 70% of actions against 100% for asking always, and missed no action that needed approval (agents and bots lab). ([Stack Assay labs](https://stackassay.com/tracks/), 2026-11)
  - Agent harness. The same kinds of output are handed over further in a coding agent than in chat. Autonomy is 0.37 points higher on a 1 to 5 scale, 0.26 with the model held the same, and two thirds of the gap is the same tasks done with more delegation. ([Anthropic](https://huggingface.co/datasets/Anthropic/EconomicIndex), 2026-05)

### Holding context

Keeping what matters in view inside one run and ranking it well as the run grows.

- **Needed** (Real work needs this capability.) No source yet.
- **Level** (A model by itself does it this well.) No source yet.
- **Limit** (This is where it stops.) One publisher.
  - Context rot: skill files cannot cover the long tail, and the agent stops ranking context well. ([Martin Casado](https://x.com/martin_casado/status/2126758746739347759), 2026-11)
- **Answer** (A system technology answers the limit or extends the capability.) Placed by us.
  - Context engineering. Answers context rot: what the agent is shown is chosen for each step, not left to pile up. ([Martin Casado](https://x.com/martin_casado/status/2126758746739347759), 2026-11; the source describes it and we placed it on this row)
- **Lift** (The technology changes the result by a measured amount.) No source yet.

## What gets built around a model

| Part | Briefs that need it | Rows it is tied to | From the lab |
| --- | --- | --- | --- |
| Evals | 66 | Knowing what it does not know, Reliability | Software factories Stack, Agent harnesses Stack, Agent simulation Stack, Model migration Stack, Agent simulation station, Model migration station, Platform suites, Assay Platform, Lab to Platform |
| Document intake | 47 | Vision | Not yet |
| Agent harness | 38 | Reliability, Working unattended | Agent harnesses Stack, Agent harnesses, Agent harnesses, Track to Stack, Build an AI company from first principles (Signal read), The Situational Awareness letter (Signal read), The Gemini 4 Neon leaderboard lead (Signal read), Coding agents as an attack surface (Signal read) |
| Browser use | 38 | Vision | Browser use, Coding agents as an attack surface (Signal read) |
| Durable schedule | 38 | Working unattended | Not yet |
| Human review | 36 | Working unattended, Knowing what it does not know, Reliability | Platform, Decisions, Assay Platform, Lab to Platform |
| Trend watch | 19 | No source ties it to a row yet | Signal reads |
| Memory and retrieval | 15 | Knowledge, learning and memory | Design systems |
| Integrations | 15 | Reliability, Knowledge, learning and memory | Not yet |
| Long-running agents | 11 | Working unattended | Agents and bots, AI agents that prepare tax returns (Signal read), Build an AI company from first principles (Signal read), The Situational Awareness letter (Signal read) |
| System One models | 9 | Working unattended | System One models, Agents and bots, AI agents that prepare tax returns (Signal read), The Situational Awareness letter (Signal read), Coding agents as an attack surface (Signal read) |
| Design system | 6 | Creativity | Design systems, AI agents that prepare tax returns (Signal read), Build an AI company from first principles (Signal read), The Situational Awareness letter (Signal read) |
| Software factory | 4 | Knowing what it does not know | Software factories Stack, Software factories, Software factories, Track to Stack, The Situational Awareness letter (Signal read), The Gemini 4 Neon leaderboard lead (Signal read) |
| Data pipeline | 4 | No source ties it to a row yet | Not yet |
| Voice | 3 | Speech | Full-duplex voice |
| Generative UI | 3 | Reliability | Generative UI, Design systems |
| Simulated customers | 2 | Social interaction | Agent simulation Stack, Agent simulation station, Agent simulation, Agent simulation, Track to Stack, The Gemini 4 Neon leaderboard lead (Signal read) |
| Explorables | 2 | Reliability | Explorables |
| Context engineering | 0 | Holding context, Instruction following, Reasoning and problem solving, Reliability | System One models, Agents and bots |
| Routing | 0 | Knowing what it does not know, Reasoning and problem solving | System One models |
| Model choice and migration | 0 | Reliability | Model migration Stack, Model migration station, Model migration, Model migration, Track to Stack |

## Briefs matched by their own task

63 of 66 briefs. Two readers, both AI models, each read the brief’s published words against the rows; a row counts only where both picked it.

| Brief | Rows both readers picked |
| --- | --- |
| [Surprise billing dispute packets for out-of-network providers](https://stackassay.com/ideas/surprise-billing-dispute-packets-for-out-of-network-providers.md) | Reasoning and problem solving, Reliability |
| [Multi-state charitable solicitation registration for small nonprofits](https://stackassay.com/ideas/multi-state-charitable-solicitation-registration-for-small-nonprofits.md) | Knowledge, learning and memory, Reliability |
| [Pirated course takedowns for course creators](https://stackassay.com/ideas/pirated-course-takedowns-for-course-creators.md) | Working unattended, Reliability |
| [Multi-state contractor licence applications and renewals](https://stackassay.com/ideas/multi-state-contractor-licence-applications-and-renewals.md) | Knowledge, learning and memory, Working unattended |
| [State payroll tax account registration for remote hires](https://stackassay.com/ideas/state-payroll-tax-account-registration-for-remote-hires.md) | Working unattended, Knowledge, learning and memory |
| [Multi-state medical licence applications for telehealth clinicians](https://stackassay.com/ideas/multi-state-medical-licence-applications-for-telehealth-clinicians.md) | Working unattended |
| [EPUB accessibility remediation for publisher backlists](https://stackassay.com/ideas/epub-accessibility-remediation-for-publisher-backlists.md) | Vision, Instruction following, Reliability |
| [EPUB accessibility remediation for the European Accessibility Act](https://stackassay.com/ideas/epub-accessibility-remediation-for-the-european-accessibility-act.md) | Vision, Instruction following |
| [Lodging tax filings for short-term rental hosts](https://stackassay.com/ideas/lodging-tax-filings-for-short-term-rental-hosts.md) | Reliability, Knowledge, learning and memory, Reasoning and problem solving |
| [EcoVadis and supplier sustainability assessments completed](https://stackassay.com/ideas/ecovadis-and-supplier-sustainability-assessments-completed.md) | Text and language, Knowing what it does not know |
| [Retailer item setup for small suppliers](https://stackassay.com/ideas/retailer-item-setup-for-small-suppliers.md) | Instruction following, Reliability, Vision, Knowledge, learning and memory |
| [Home care licence application and policy manuals](https://stackassay.com/ideas/home-care-licence-application-and-policy-manuals.md) | Text and language, Knowledge, learning and memory |
| [Chargeback dispute packets for subscription and travel merchants](https://stackassay.com/ideas/chargeback-dispute-packets-for-subscription-and-travel-merchants.md) | Instruction following, Reliability |
| [Continuing-education course approval applications by board](https://stackassay.com/ideas/continuing-education-course-approval-applications-by-board.md) | Knowledge, learning and memory, Instruction following |
| [Safety data sheets for small chemical formulators](https://stackassay.com/ideas/safety-data-sheets-for-small-chemical-formulators.md) | Reasoning and problem solving, Knowledge, learning and memory, Reliability |
| [Deduction recovery for food brands selling through distributors](https://stackassay.com/ideas/deduction-recovery-for-food-brands-selling-through-distributors.md) | Reasoning and problem solving |
| [Lobbying disclosure filings for small lobbying firms](https://stackassay.com/ideas/lobbying-disclosure-filings-for-small-lobbying-firms.md) | Reliability, Knowledge, learning and memory |
| [Simple permit packets for reroofs, water heaters and HVAC changeouts](https://stackassay.com/ideas/simple-permit-packets-for-reroofs-water-heaters-and-hvac-changeouts.md) | Working unattended, Knowledge, learning and memory |
| [Amazon vendor shortage and chargeback disputes](https://stackassay.com/ideas/amazon-vendor-shortage-and-chargeback-disputes.md) | Reasoning and problem solving |
| [Course material accessibility remediation for public colleges](https://stackassay.com/ideas/course-material-accessibility-remediation-for-public-colleges.md) | Vision |
| [Multi-state charitable solicitation registration](https://stackassay.com/ideas/multi-state-charitable-solicitation-registration.md) | Knowledge, learning and memory |
| [Google Business Profile suspension appeals and reinstatement](https://stackassay.com/ideas/google-business-profile-suspension-appeals-and-reinstatement.md) | Text and language, Instruction following |
| [Student data privacy agreement desk for edtech vendors](https://stackassay.com/ideas/student-data-privacy-agreement-desk-for-edtech-vendors.md) | Text and language |
| [App store deadline updates for apps whose developer left](https://stackassay.com/ideas/app-store-deadline-updates-for-apps-whose-developer-left.md) | Reasoning and problem solving, Working unattended |
| [Provider credentialing and payer enrolment for small groups](https://stackassay.com/ideas/provider-credentialing-and-payer-enrolment-for-small-groups.md) | Reliability, Working unattended, Speech |
| [Material compliance declarations for component makers](https://stackassay.com/ideas/material-compliance-declarations-for-component-makers.md) | Knowledge, learning and memory, Instruction following |
| [County-specific eviction filing packets for property managers](https://stackassay.com/ideas/county-specific-eviction-filing-packets-for-property-managers.md) | Text and language, Knowledge, learning and memory, Reliability |
| [Sign permit packets for sign companies](https://stackassay.com/ideas/sign-permit-packets-for-sign-companies.md) | Reasoning and problem solving, Knowledge, learning and memory |
| [Google Business Profile suspension reinstatement](https://stackassay.com/ideas/google-business-profile-suspension-reinstatement.md) | Text and language, Instruction following |
| [Nonresident pharmacy licences across states](https://stackassay.com/ideas/nonresident-pharmacy-licences-across-states.md) | Knowledge, learning and memory, Reliability, Working unattended |
| [Dissertation formatting to the university template](https://stackassay.com/ideas/dissertation-formatting-to-the-university-template.md) | Instruction following, Reliability |
| [Distributor deduction recovery for emerging food brands](https://stackassay.com/ideas/distributor-deduction-recovery-for-emerging-food-brands.md) | Reasoning and problem solving, Reliability |
| [State nursing licence packets for foreign-trained nurses](https://stackassay.com/ideas/state-nursing-licence-packets-for-foreign-trained-nurses.md) | Working unattended, Knowledge, learning and memory |
| [Delivery-platform error charge disputes for restaurants](https://stackassay.com/ideas/delivery-platform-error-charge-disputes-for-restaurants.md) | Reasoning and problem solving, Instruction following |
| [Short-term rental permit applications and renewals](https://stackassay.com/ideas/short-term-rental-permit-applications-and-renewals.md) | Instruction following, Knowledge, learning and memory |
| [Lien sale and abandoned-vehicle notices for towing companies](https://stackassay.com/ideas/lien-sale-and-abandoned-vehicle-notices-for-towing-companies.md) | Reliability, Knowledge, learning and memory |
| [Security questionnaire completion for software vendors](https://stackassay.com/ideas/security-questionnaire-completion-for-software-vendors.md) | Text and language, Knowledge, learning and memory, Knowing what it does not know |
| [Insurance eligibility checked before every dental appointment](https://stackassay.com/ideas/insurance-eligibility-checked-before-every-dental-appointment.md) | Reliability, Working unattended |
| [Form 5472 and pro forma 1120 for foreign-owned LLCs](https://stackassay.com/ideas/form-5472-and-pro-forma-1120-for-foreign-owned-llcs.md) | Reasoning and problem solving |
| [Counterfeit and infringement takedowns on marketplaces](https://stackassay.com/ideas/counterfeit-and-infringement-takedowns-on-marketplaces.md) | Working unattended |
| [Brief cite-checking and court-rule formatting for small firms](https://stackassay.com/ideas/brief-cite-checking-and-court-rule-formatting-for-small-firms.md) | Text and language, Knowing what it does not know, Reliability, Instruction following |
| [IEP review and meeting preparation report for parents](https://stackassay.com/ideas/iep-review-and-meeting-preparation-report-for-parents.md) | Text and language, Knowledge, learning and memory, Reasoning and problem solving |
| [Marketplace seller reinstatement appeals](https://stackassay.com/ideas/marketplace-seller-reinstatement-appeals.md) | Text and language, Social interaction |
| [Foreign registration and annual reports for remote tiny companies](https://stackassay.com/ideas/foreign-registration-and-annual-reports-for-remote-tiny-companies.md) | Knowledge, learning and memory |
| [Children's product certificates and test plans for importers](https://stackassay.com/ideas/children-s-product-certificates-and-test-plans-for-importers.md) | Instruction following |
| [Water and wastewater operator exam preparation by state](https://stackassay.com/ideas/water-and-wastewater-operator-exam-preparation-by-state.md) | Reasoning and problem solving, Knowledge, learning and memory |
| [Speed-to-lead phone and text responder for home services](https://stackassay.com/ideas/speed-to-lead-phone-and-text-responder-for-home-services.md) | Speech, Text and language, Social interaction, Working unattended, Reliability |
| [Harassment-prevention training with completion records](https://stackassay.com/ideas/harassment-prevention-training-with-completion-records.md) | Knowledge, learning and memory, Reliability |
| [Catch-up bookkeeping for businesses behind on their books](https://stackassay.com/ideas/catch-up-bookkeeping-for-businesses-behind-on-their-books.md) | Reasoning and problem solving, Reliability |
| [Short-term rental permits obtained and renewed for hosts](https://stackassay.com/ideas/short-term-rental-permits-obtained-and-renewed-for-hosts.md) | Instruction following, Knowledge, learning and memory |
| [Visa application checks and packets for travellers](https://stackassay.com/ideas/visa-application-checks-and-packets-for-travellers.md) | Vision, Instruction following |
| [Coach background and safety training checks for youth leagues](https://stackassay.com/ideas/coach-background-and-safety-training-checks-for-youth-leagues.md) | Reliability, Instruction following |
| [Medicaid billing and visit verification clean-up for home care](https://stackassay.com/ideas/medicaid-billing-and-visit-verification-clean-up-for-home-care.md) | Reasoning and problem solving, Reliability |
| [10DLC brand and campaign registration approved first time](https://stackassay.com/ideas/10dlc-brand-and-campaign-registration-approved-first-time.md) | Text and language, Instruction following |
| [DMARC enforcement without breaking mail](https://stackassay.com/ideas/dmarc-enforcement-without-breaking-mail.md) | Reasoning and problem solving, Reliability |
| [Google Business Profile reinstatement and upkeep for local trades](https://stackassay.com/ideas/google-business-profile-reinstatement-and-upkeep-for-local-trades.md) | Instruction following, Reliability |
| [PCI DSS self-assessment completion for small merchants](https://stackassay.com/ideas/pci-dss-self-assessment-completion-for-small-merchants.md) | Reasoning and problem solving, Knowledge, learning and memory |
| [Written information security plans for tax preparers](https://stackassay.com/ideas/written-information-security-plans-for-tax-preparers.md) | Text and language, Instruction following |
| [Benefit manager audit response packets for independent pharmacies](https://stackassay.com/ideas/benefit-manager-audit-response-packets-for-independent-pharmacies.md) | Vision |
| [Catch-up bookkeeping for sole proprietors years behind](https://stackassay.com/ideas/catch-up-bookkeeping-for-sole-proprietors-years-behind.md) | Reasoning and problem solving, Knowing what it does not know |
| [Hacked WordPress site cleanup and hardening](https://stackassay.com/ideas/hacked-wordpress-site-cleanup-and-hardening.md) | Reasoning and problem solving, Working unattended |
| [Supabase and Firebase access-rule audit with fixes shipped](https://stackassay.com/ideas/supabase-and-firebase-access-rule-audit-with-fixes-shipped.md) | Reasoning and problem solving, Reliability |
| [Production-readiness audit for AI-built apps](https://stackassay.com/ideas/production-readiness-audit-for-ai-built-apps.md) | Reasoning and problem solving, Reliability |

## Sources

- [Vals AI benchmark pages: what each benchmark tests](https://www.vals.ai/benchmarks), Vals AI, published 2026-12-03. Read in part on 2026-12-05.
- [What agents lack on long-running work](https://x.com/martin_casado/status/2126758746739347759), Martin Casado, published 2026-11-28. Read in part on 2026-12-05.
- [The applied AI opportunity](https://x.com/levie/status/2126799282208710821), Aaron Levie, published 2026-11-29. Read in part on 2026-12-05.
- [Stack Assay lab tracks: the findings of eleven tracks](https://stackassay.com/tracks/), Stack Assay labs, published 2026-11-29. Read in part on 2026-12-05.
- [Q4 2026 capability update](https://metr.org/blog/2026-11-20-q4-2026-capability-update/), METR, published 2026-11-20. Read in full on 2026-12-06.
- [Anthropic Economic Index: the March and June 2026 reports and their task tables](https://huggingface.co/datasets/Anthropic/EconomicIndex), Anthropic, published 2026-06-26. Read in full on 2026-12-06.
- [How Far Is Document Parsing from Solved? PureDocBench](https://arxiv.org/abs/2605.07492), Institute of Automation, Chinese Academy of Sciences, and co-authors, published 2026-05-08. Read in full on 2026-12-06.
- [OmniDocBench: the end-to-end leaderboard, v1.6](https://github.com/opendatalab/OmniDocBench), OpenDataLab, published 2026-12-04. Read in part on 2026-12-06.
