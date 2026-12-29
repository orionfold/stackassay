---
title: "AI engineer"
url: https://stackassay.com/roles/ai-engineer/
updated: 2026-12-18
publisher: Stack Assay
license: https://creativecommons.org/licenses/by/4.0/
---

# AI engineer

An AI engineer builds products on language models that someone else trained. The job grew out of machine learning engineering and software engineering, and the title spread from 2023. Shipping software that holds up in production and finding out why it fails carry over from those roles. Training models has become an option rather than the core of the work, and engineering features from company data has faded. The new work is prompts, the context the model sees, evals, and the cost and speed of each answer.

9 jobs in this role today: 3 new, 4 changed, 1 unchanged, 1 fading. 45 lines, each with its quote, from 12 sources. Reviewed 2026-12-18. Every quote here was found word for word in the page it cites.

## What the job is now

### New: 3 jobs

#### Give the model the right context

Connect the model to search, documents, tools and memory so it can answer from what it is given.

**Building on language models, 2023 to 2026**

- Huyen wrote in 2023 about building applications on embeddings made by language models.
  > use LLMs to generate embeddings and then build your ML applications on top of these embeddings

  [Building LLM applications for production](https://huyenchip.com/2023/04/11/llm-engineering.html), Chip Huyen, huyenchip.com, 2023-04-11
- Anthropic describes the building block of an agent as a model with retrieval, tools and memory added.
  > The basic building block of agentic systems is an LLM enhanced with augmentations such as retrieval, tools, and memory.

  [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents), Erik Schluntz and Barry Zhang, Anthropic, 2024-12-19
- Anthropic asks for tools that are documented and tested for the model to use.
  > Carefully craft your agent-computer interface (ACI) through thorough tool documentation and testing.

  [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents), Erik Schluntz and Barry Zhang, Anthropic, 2024-12-19
- Ramp's posting names retrieval and structured extraction among its projects.
  > AI Agents, Retrieval-Augmented Generation, Structured Extraction

  [Applied AI Engineer](https://jobs.ashbyhq.com/ramp/d204e136-2749-42de-82b4-88a0dd352090), Ramp, 2026-12-18

#### Write and manage prompts

Write the instructions the model follows and track how each version performs.

**Building on language models, 2023 to 2026**

- Huyen noted in 2023 that a changed prompt fails silently where changed code would throw an error.
  > if someone accidentally changes a prompt, it will still run but give very different outputs

  [Building LLM applications for production](https://huyenchip.com/2023/04/11/llm-engineering.html), Chip Huyen, huyenchip.com, 2023-04-11
- She advised keeping every prompt under version control with its results.
  > It’s essential to version and track the performance of each prompt.

  [Building LLM applications for production](https://huyenchip.com/2023/04/11/llm-engineering.html), Chip Huyen, huyenchip.com, 2023-04-11
- swyx wrote in 2023 that prompt engineering was overhyped and would last.
  > Prompt Engineering was both overhyped and here to stay

  [The Rise of the AI Engineer](https://www.latent.space/p/ai-engineer), swyx (Shawn Wang), Latent Space, 2023-06-30
- Stripe's 2026 posting asks for experience that goes past prompts alone.
  > LLM-powered tools, or workflow automation beyond basic prompt engineering

  [AI Engineer](https://stripe.com/jobs/search?gh_jid=8144196), Stripe, 2026-12-18

#### Weigh quality against cost and speed

Choose models and designs by what each answer costs and how long it takes.

**Building on language models, 2023 to 2026**

- Huyen wrote in 2023 that the cost of these systems sits in running the model.
  > The cost of LLMOps is in inference.

  [Building LLM applications for production](https://huyenchip.com/2023/04/11/llm-engineering.html), Chip Huyen, huyenchip.com, 2023-04-11
- Anthropic wrote that agents buy better results with time and money.
  > Agentic systems often trade latency and cost for better task performance

  [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents), Erik Schluntz and Barry Zhang, Anthropic, 2024-12-19
- Anthropic gives sending easy questions to smaller, cheaper models as one pattern.
  > Routing easy/common questions to smaller, cost-efficient models

  [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents), Erik Schluntz and Barry Zhang, Anthropic, 2024-12-19
- Glean's posting asks for fixes that weigh quality against speed and cost.
  > weighing quality against latency and cost

  [AI Engineer - Data and Evals](https://job-boards.greenhouse.io/gleanwork/jobs/4746908005), Glean, 2026-12-18

### Changed: 4 jobs

#### Build the system around the model

Write the code that feeds the model, calls it and acts on what it returns.

**Building on language models, 2023 to 2026**

- Huyen wrote in 2023 about applications that chain several model tasks with ordinary control flow.
  > how to compose multiple tasks with control flows

  [Building LLM applications for production](https://huyenchip.com/2023/04/11/llm-engineering.html), Chip Huyen, huyenchip.com, 2023-04-11
- Anthropic wrote in December 2024 that an agent is usually a model calling tools in a loop.
  > They are typically just LLMs using tools based on environmental feedback in a loop.

  [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents), Erik Schluntz and Barry Zhang, Anthropic, 2024-12-19
- Anthropic advised starting with the model's API directly and few layers of framework.
  > We suggest that developers start by using LLM APIs directly: many patterns can be implemented in a few lines of code.

  [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents), Erik Schluntz and Barry Zhang, Anthropic, 2024-12-19

**Machine learning engineering, 2015 to 2022**

- Google researchers wrote in 2015 that the model's own code is a small part of a real system.
  > Only a small fraction of real-world ML systems is composed of the ML code

  [Hidden Technical Debt in Machine Learning Systems](https://papers.nips.cc/paper_files/paper/2015/file/86df7dcfd896fcaf2674f757a2463eba-Paper.pdf), D. Sculley, Gary Holt, Daniel Golovin, Eugene Davydov, Todd Phillips, Dietmar Ebner, Vinay Chaudhary, Michael Young, Jean-François Crespo and Dan Dennison (Google), Advances in Neural Information Processing Systems 28 (NIPS 2015), 2015
- The same paper put the share of glue code in a mature system at 95 percent or more.
  > might end up being (at most) 5% machine learning code and (at least) 95% glue code

  [Hidden Technical Debt in Machine Learning Systems](https://papers.nips.cc/paper_files/paper/2015/file/86df7dcfd896fcaf2674f757a2463eba-Paper.pdf), D. Sculley, Gary Holt, Daniel Golovin, Eugene Davydov, Todd Phillips, Dietmar Ebner, Vinay Chaudhary, Michael Young, Jean-François Crespo and Dan Dennison (Google), Advances in Neural Information Processing Systems 28 (NIPS 2015), 2015
- Zinkevich's first advice was a sound pipeline from end to end.
  > Make sure your pipeline is solid end to end.

  [Rules of Machine Learning: Best Practices for ML Engineering](https://web.archive.org/web/20181230102817/https://developers.google.com/machine-learning/guides/rules-of-ml/), Martin Zinkevich, Google, 2018-10-24

#### Train models

Fit a model to the task, from the company's data or on top of a model someone else trained.

**Building on language models, 2023 to 2026**

- swyx quoted Andrej Karpathy in June 2023 saying an AI engineer may never train a model.
  > One can be quite successful in this role without ever training anything.

  [The Rise of the AI Engineer](https://www.latent.space/p/ai-engineer), swyx (Shawn Wang), Latent Space, 2023-06-30
- The same essay says a product now starts from a prompt, with data for fine-tuning gathered later.
  > a product manager/software engineer can prompt an LLM, and build/validate a product idea, before getting specific data to finetune

  [The Rise of the AI Engineer](https://www.latent.space/p/ai-engineer), swyx (Shawn Wang), Latent Space, 2023-06-30
- Ramp's posting still lists fine-tuning and inference among the projects.
  > fine-tuning models, and build infrastructure for LLM inference

  [Applied AI Engineer](https://jobs.ashbyhq.com/ramp/d204e136-2749-42de-82b4-88a0dd352090), Ramp, 2026-12-18

**Machine learning engineering, 2015 to 2022**

- Uber's 2017 platform covered the whole path from data and training to serving and watching predictions.
  > manage data, train, evaluate, and deploy models, make predictions, and monitor predictions

  [Meet Michelangelo: Uber's Machine Learning Platform](https://www.uber.com/blog/michelangelo-machine-learning-platform/), Jeremy Hermann and Mike Del Balso, Uber, 2017-09-05
- Uber's engineers trained many models to find one worth keeping.
  > it is not uncommon to train hundreds of models that do not make the cut

  [Meet Michelangelo: Uber's Machine Learning Platform](https://www.uber.com/blog/michelangelo-machine-learning-platform/), Jeremy Hermann and Mike Del Balso, Uber, 2017-09-05

#### Measure quality

Decide what a good result is and check the system against it before and after release.

**Building on language models, 2023 to 2026**

- swyx wrote in 2023 that evals for the product are the AI engineer's job.
  > AI Engineers should certainly view product-specific data and evals as their job

  [The Rise of the AI Engineer](https://www.latent.space/p/ai-engineer), swyx (Shawn Wang), Latent Space, 2023-06-30
- Hamel Husain wrote in March 2024 that failed AI products share a missing evaluation system.
  > unsuccessful products almost always share a common root cause: a failure to create robust evaluation systems

  [Your AI Product Needs Evals](https://hamel.dev/blog/posts/evals/), Hamel Husain, hamel.dev, 2024-03-29
- Glean's posting asks for eval sets built from real use and past failures.
  > Build evalsets and benchmarks from expert-curated examples, production data, synthetic data, and past failures

  [AI Engineer - Data and Evals](https://job-boards.greenhouse.io/gleanwork/jobs/4746908005), Glean, 2026-12-18
- Glean also asks for model graders checked against human labels.
  > Build agentic LLM verifiers for correctness, groundedness, citation quality, and task success, and calibrate them against human labels using clear rubrics.

  [AI Engineer - Data and Evals](https://job-boards.greenhouse.io/gleanwork/jobs/4746908005), Glean, 2026-12-18

**Machine learning engineering, 2015 to 2022**

- Uber computed standard metrics for each trained model and kept them in a report.
  > performance metrics (e.g., ROC curve and PR curve) are computed and combined into a model evaluation report

  [Meet Michelangelo: Uber's Machine Learning Platform](https://www.uber.com/blog/michelangelo-machine-learning-platform/), Jeremy Hermann and Mike Del Balso, Uber, 2017-09-05
- Zinkevich's second rule put metrics first.
  > First, design and implement metrics.

  [Rules of Machine Learning: Best Practices for ML Engineering](https://web.archive.org/web/20181230102817/https://developers.google.com/machine-learning/guides/rules-of-ml/), Martin Zinkevich, Google, 2018-10-24

#### Find and fix failures in a running system

Watch the live system and trace what went wrong.

**Building on language models, 2023 to 2026**

- Husain wrote in 2024 that engineers should make it easy to read the model's traces.
  > You must remove all friction from the process of looking at data.

  [Your AI Product Needs Evals](https://hamel.dev/blog/posts/evals/), Hamel Husain, hamel.dev, 2024-03-29
- Glean asks the engineer to trace failures and turn eval results into fixes.
  > Diagnose failures by slice and trace, and turn eval results into concrete fixes

  [AI Engineer - Data and Evals](https://job-boards.greenhouse.io/gleanwork/jobs/4746908005), Glean, 2026-12-18
- Brex asks the engineer to talk with customers and look into failures.
  > talk directly with customers, investigate failures, and use feedback and observed outcomes

  [AI Engineer, Workbench](https://www.brex.com/careers/8606845002), Brex, 2026-12-18

**Machine learning engineering, 2015 to 2022**

- Google researchers wrote in 2015 that ML systems were quick to build and costly to keep running.
  > developing and deploying ML systems is relatively fast and cheap, but maintaining them over time is difficult and expensive

  [Hidden Technical Debt in Machine Learning Systems](https://papers.nips.cc/paper_files/paper/2015/file/86df7dcfd896fcaf2674f757a2463eba-Paper.pdf), D. Sculley, Gary Holt, Daniel Golovin, Eugene Davydov, Todd Phillips, Dietmar Ebner, Vinay Chaudhary, Michael Young, Jean-François Crespo and Dan Dennison (Google), Advances in Neural Information Processing Systems 28 (NIPS 2015), 2015
- The paper said a system stays reliable only with live monitoring.
  > Comprehensive live monitoring of system behavior in real time combined with automated response is critical for long-term system reliability.

  [Hidden Technical Debt in Machine Learning Systems](https://papers.nips.cc/paper_files/paper/2015/file/86df7dcfd896fcaf2674f757a2463eba-Paper.pdf), D. Sculley, Gary Holt, Daniel Golovin, Eugene Davydov, Todd Phillips, Dietmar Ebner, Vinay Chaudhary, Michael Young, Jean-François Crespo and Dan Dennison (Google), Advances in Neural Information Processing Systems 28 (NIPS 2015), 2015
- Zinkevich warned that machine learning systems fail without a sign.
  > Watch for silent failures. This is a problem that occurs more for machine learning systems

  [Rules of Machine Learning: Best Practices for ML Engineering](https://web.archive.org/web/20181230102817/https://developers.google.com/machine-learning/guides/rules-of-ml/), Martin Zinkevich, Google, 2018-10-24

### Unchanged: 1 job

#### Ship software that works in production

Turn a working idea into a system that real users can rely on.

**Building on language models, 2023 to 2026**

- Chip Huyen wrote in April 2023 that a demo is easy and a production system is hard.
  > It’s easy to make something cool with LLMs, but very hard to make something production-ready with them.

  [Building LLM applications for production](https://huyenchip.com/2023/04/11/llm-engineering.html), Chip Huyen, huyenchip.com, 2023-04-11
- Ramp's 2026 posting asks for whole AI projects shipped from front to back.
  > Ship full-stack AI projects end to end

  [Applied AI Engineer](https://jobs.ashbyhq.com/ramp/d204e136-2749-42de-82b4-88a0dd352090), Ramp, 2026-12-18
- Stripe's posting asks the engineer to harden tools that others started.
  > Take high-potential tools and workflows built by SAs and managers and harden them into scalable, maintainable, production-grade solutions

  [AI Engineer](https://stripe.com/jobs/search?gh_jid=8144196), Stripe, 2026-12-18
- Stripe also asks for fluency with AI coding tools without leaning on them.
  > fluent with AI-assisted development but not dependent on it

  [AI Engineer](https://stripe.com/jobs/search?gh_jid=8144196), Stripe, 2026-12-18

**Machine learning engineering, 2015 to 2022**

- Martin Zinkevich of Google wrote that most problems in machine learning work are engineering problems.
  > Most of the problems you will face are, in fact, engineering problems.

  [Rules of Machine Learning: Best Practices for ML Engineering](https://web.archive.org/web/20181230102817/https://developers.google.com/machine-learning/guides/rules-of-ml/), Martin Zinkevich, Google, 2018-10-24
- Uber's engineers wrote in 2017 that before their platform there was no set way to put a model into production.
  > there was no established path to deploying a model into production

  [Meet Michelangelo: Uber's Machine Learning Platform](https://www.uber.com/blog/michelangelo-machine-learning-platform/), Jeremy Hermann and Mike Del Balso, Uber, 2017-09-05

### Fading: 1 job

#### Engineer features from the company's data

Turn raw records into the signals a model learns from.

**Building on language models, 2023 to 2026**

- swyx wrote in 2023 that feature stores belonged to the earlier generation of machine learning work.
  > Where the existing generation of ML might have been focused on fraud risk, recommendation systems, anomaly detection, and feature stores

  [The Rise of the AI Engineer](https://www.latent.space/p/ai-engineer), swyx (Shawn Wang), Latent Space, 2023-06-30
- He wrote that the AI engineers he named had not come through machine learning courses.
  > none of the highly effective AI Engineers I named above have done the equivalent work of the Andrew Ng Coursera courses

  [The Rise of the AI Engineer](https://www.latent.space/p/ai-engineer), swyx (Shawn Wang), Latent Space, 2023-06-30

**Machine learning engineering, 2015 to 2022**

- Zinkevich wrote in 2018 that most gains came from features and not from the algorithm.
  > most of the gains come from great features, not great machine learning algorithms

  [Rules of Machine Learning: Best Practices for ML Engineering](https://web.archive.org/web/20181230102817/https://developers.google.com/machine-learning/guides/rules-of-ml/), Martin Zinkevich, Google, 2018-10-24
- Uber built shared feature pipelines so teams did not repeat the work.
  > generate the features in a way that is shareable across teams

  [Meet Michelangelo: Uber's Machine Learning Platform](https://www.uber.com/blog/michelangelo-machine-learning-platform/), Jeremy Hermann and Mike Del Balso, Uber, 2017-09-05

## How it got here

- **Machine learning engineering, 2015 to 2022.** A 2015 Google paper, a 2017 Uber post and Google's 2018 rules for machine learning describe engineers who train models on their company's own data, build the pipelines around them and keep them running. None of them mentions a language model.
- **Building on language models, 2023 to 2026.** From April 2023 the sources describe engineers who build on models reached through an API. Postings live in December 2026 ask for agents and evals.

## One title, more than one job

- **A product feature or a platform for agents.** At Brex the first project is a platform that other teams bring their agents to.
  > Your first substantial project will be evolving the existing workbench into an extensible platform that can support multiple agent experiences

  [AI Engineer, Workbench](https://www.brex.com/careers/8606845002), Brex, 2026-12-18
- **Internal tools.** At Stripe the engineer builds tools for the company's own solutions architects.
  > Architect and build internal tools, agents, and automated workflows that accelerate SA and manager productivity

  [AI Engineer](https://stripe.com/jobs/search?gh_jid=8144196), Stripe, 2026-12-18
- **Evals as a team of its own.** At Glean a separate team owns data and evaluation for the AI products.
  > Our team owns data and evaluation science for Glean's AI products.

  [AI Engineer - Data and Evals](https://job-boards.greenhouse.io/gleanwork/jobs/4746908005), Glean, 2026-12-18
- **Close to serving and fine-tuning.** At Ramp the job reaches down into the infrastructure that serves and tunes models.
  > Build and integrate components for AI infrastructure, supporting production-level inference and fine-tuning

  [Applied AI Engineer](https://jobs.ashbyhq.com/ramp/d204e136-2749-42de-82b4-88a0dd352090), Ramp, 2026-12-18
- **A title apart from machine learning engineer.** LinkedIn counts the two titles apart, and in 2025 AI engineers' share of software hires was 14 times its 2019 level.
  > AI Engineers now account for a share of hires that is 14 times higher than in 2019 and 10 times higher than in 2022.

  [U.S. Software Engineer Talent Landscape](https://economicgraph.linkedin.com/content/dam/me/economicgraph/en-us/PDF/us-software-engineer-talent-landscape-2026.pdf), Caroline Liongosari, Danielle Kavanagh-Smith, Kory Kantenga and Mar Carpanelli, LinkedIn Economic Graph, 2026-02

## Ideas this role can build

Beside each idea is how many of the capabilities it takes this role’s jobs answer.

- [Amazon vendor shortage and chargeback disputes](https://stackassay.com/ideas/amazon-vendor-shortage-and-chargeback-disputes.md): 5 of 7 capabilities
- [Chargeback dispute packets for subscription and travel merchants](https://stackassay.com/ideas/chargeback-dispute-packets-for-subscription-and-travel-merchants.md): 5 of 6 capabilities
- [Deduction recovery for food brands selling through distributors](https://stackassay.com/ideas/deduction-recovery-for-food-brands-selling-through-distributors.md): 5 of 7 capabilities
- [Distributor deduction recovery for emerging food brands](https://stackassay.com/ideas/distributor-deduction-recovery-for-emerging-food-brands.md): 5 of 7 capabilities
- [Benefit manager audit response packets for independent pharmacies](https://stackassay.com/ideas/benefit-manager-audit-response-packets-for-independent-pharmacies.md): 4 of 6 capabilities
- [Catch-up bookkeeping for businesses behind on their books](https://stackassay.com/ideas/catch-up-bookkeeping-for-businesses-behind-on-their-books.md): 4 of 6 capabilities
- [Catch-up bookkeeping for sole proprietors years behind](https://stackassay.com/ideas/catch-up-bookkeeping-for-sole-proprietors-years-behind.md): 4 of 5 capabilities
- [Coach background and safety training checks for youth leagues](https://stackassay.com/ideas/coach-background-and-safety-training-checks-for-youth-leagues.md): 4 of 5 capabilities
- [Course material accessibility remediation for public colleges](https://stackassay.com/ideas/course-material-accessibility-remediation-for-public-colleges.md): 4 of 6 capabilities
- [EcoVadis and supplier sustainability assessments completed](https://stackassay.com/ideas/ecovadis-and-supplier-sustainability-assessments-completed.md): 4 of 6 capabilities
- [EPUB accessibility remediation for publisher backlists](https://stackassay.com/ideas/epub-accessibility-remediation-for-publisher-backlists.md): 4 of 6 capabilities
- [Marketplace seller reinstatement appeals](https://stackassay.com/ideas/marketplace-seller-reinstatement-appeals.md): 4 of 6 capabilities
- [Material compliance declarations for component makers](https://stackassay.com/ideas/material-compliance-declarations-for-component-makers.md): 4 of 6 capabilities
- [Security questionnaire completion for software vendors](https://stackassay.com/ideas/security-questionnaire-completion-for-software-vendors.md): 4 of 6 capabilities
- [Speed-to-lead phone and text responder for home services](https://stackassay.com/ideas/speed-to-lead-phone-and-text-responder-for-home-services.md): 4 of 6 capabilities
- [State nursing licence packets for foreign-trained nurses](https://stackassay.com/ideas/state-nursing-licence-packets-for-foreign-trained-nurses.md): 4 of 6 capabilities
- [Student data privacy agreement desk for edtech vendors](https://stackassay.com/ideas/student-data-privacy-agreement-desk-for-edtech-vendors.md): 4 of 6 capabilities
- [App store deadline updates for apps whose developer left](https://stackassay.com/ideas/app-store-deadline-updates-for-apps-whose-developer-left.md): 3 of 5 capabilities
- [Delivery-platform error charge disputes for restaurants](https://stackassay.com/ideas/delivery-platform-error-charge-disputes-for-restaurants.md): 3 of 5 capabilities
- [Dissertation formatting to the university template](https://stackassay.com/ideas/dissertation-formatting-to-the-university-template.md): 3 of 5 capabilities
- [DMARC enforcement without breaking mail](https://stackassay.com/ideas/dmarc-enforcement-without-breaking-mail.md): 3 of 5 capabilities
- [Form 5472 and pro forma 1120 for foreign-owned LLCs](https://stackassay.com/ideas/form-5472-and-pro-forma-1120-for-foreign-owned-llcs.md): 3 of 5 capabilities
- [Hacked WordPress site cleanup and hardening](https://stackassay.com/ideas/hacked-wordpress-site-cleanup-and-hardening.md): 3 of 5 capabilities
- [Insurance eligibility checked before every dental appointment](https://stackassay.com/ideas/insurance-eligibility-checked-before-every-dental-appointment.md): 3 of 5 capabilities
- [Production-readiness audit for AI-built apps](https://stackassay.com/ideas/production-readiness-audit-for-ai-built-apps.md): 3 of 5 capabilities
- [Supabase and Firebase access-rule audit with fixes shipped](https://stackassay.com/ideas/supabase-and-firebase-access-rule-audit-with-fixes-shipped.md): 3 of 4 capabilities

## What we could not source

- A dated job posting for a machine learning engineer or software engineer from before 2023, in its own words. None was read, so the earlier era rests on a paper, a company post and an engineering guide.
- The Bureau of Labor Statistics handbook page for software developers. The live page refused the fetch and its archive copy held only the archive's own banner, so no official description of the earlier job is stored.
- A source saying feature engineering has ended. The faded job rests on one 2023 essay that places feature stores with the earlier generation of machine learning work. No 2026 posting read here asks for it.
- A head count of people who hold the title. LinkedIn reports shares of hires and growth, not a number of people.
- A clean posting from Figma. Its posting titled AI Engineer describes finance systems work, so it was left out.
- What the job pays across employers. Only Brex and Glean state a base salary range.

## Sources

12 sources, each read and kept on file.

- [Hidden Technical Debt in Machine Learning Systems](https://papers.nips.cc/paper_files/paper/2015/file/86df7dcfd896fcaf2674f757a2463eba-Paper.pdf), D. Sculley, Gary Holt, Daniel Golovin, Eugene Davydov, Todd Phillips, Dietmar Ebner, Vinay Chaudhary, Michael Young, Jean-François Crespo and Dan Dennison (Google), Advances in Neural Information Processing Systems 28 (NIPS 2015), 2015, report. A peer-reviewed conference paper by Google engineers. Text taken from the PDF with pdftotext, so lines wrap and one hyphenated word is joined.
- [Meet Michelangelo: Uber's Machine Learning Platform](https://www.uber.com/blog/michelangelo-machine-learning-platform/), Jeremy Hermann and Mike Del Balso, Uber, 2017-09-05, company post. The stored page also carries Uber's site menus.
- [Rules of Machine Learning: Best Practices for ML Engineering](https://web.archive.org/web/20181230102817/https://developers.google.com/machine-learning/guides/rules-of-ml/), Martin Zinkevich, Google, 2018-10-24, essay. Read from the Internet Archive copy of December 30, 2018, which says the page was last updated October 24, 2018. The live page has since been revised. The stored text begins with the archive's own banner.
- [Building LLM applications for production](https://huyenchip.com/2023/04/11/llm-engineering.html), Chip Huyen, huyenchip.com, 2023-04-11, essay. A later note at the top points to the author's book AI Engineering. It is not quoted.
- [The Rise of the AI Engineer](https://www.latent.space/p/ai-engineer), swyx (Shawn Wang), Latent Space, 2023-06-30, essay. The essay that named the title. The page shows Latent Space as the byline, and the author's note names his cohost. The stored page also carries newsletter sign-up text and links to other posts. The line from Andrej Karpathy is his, quoted in the essay.
- [Your AI Product Needs Evals](https://hamel.dev/blog/posts/evals/), Hamel Husain, hamel.dev, 2024-03-29, essay. Written from a case study at Rechat, a real estate software company.
- [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents), Erik Schluntz and Barry Zhang, Anthropic, 2024-12-19, company post. The page signs it Erik S. and Barry Zhang. A note added later says much of the tooling it describes has changed, and the page now names newer models than it did in 2024.
- [U.S. Software Engineer Talent Landscape](https://economicgraph.linkedin.com/content/dam/me/economicgraph/en-us/PDF/us-software-engineer-talent-landscape-2026.pdf), Caroline Liongosari, Danielle Kavanagh-Smith, Kory Kantenga and Mar Carpanelli, LinkedIn Economic Graph, 2026-02, report. Text taken from the PDF with pdftotext, so lines wrap and chart labels appear between paragraphs.
- [AI Engineer - Data and Evals](https://job-boards.greenhouse.io/gleanwork/jobs/4746908005), Glean, 2026-12-18, posting. Live on the day read. Text from the Greenhouse job board API, last updated there on 2026-10-22.
- [AI Engineer](https://stripe.com/jobs/search?gh_jid=8144196), Stripe, 2026-12-18, posting. Live on the day read. Text from the Greenhouse job board API, first published there on 2026-10-07 and updated on 2026-12-15. The job sits in Stripe's Solutions Architecture group.
- [AI Engineer, Workbench](https://www.brex.com/careers/8606845002), Brex, 2026-12-18, posting. Live on the day read. Text from the Greenhouse job board API, first published there on 2026-06-24 and updated on 2026-12-01.
- [Applied AI Engineer](https://jobs.ashbyhq.com/ramp/d204e136-2749-42de-82b4-88a0dd352090), Ramp, 2026-12-18, posting. Live and listed on the day read. Text from the Ashby job board API, published there on 2026-01-12. The posting page itself serves no text without a browser.

Text and data under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): quote it with a link to the page.
