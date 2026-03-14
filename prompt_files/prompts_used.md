## Constitution

/prompts:speckit.constitution Use the file `./prompt_files/constitution_prompt.md` to guide your constitution creation. Please also look at `./prompt_files/project_description.md` for a better idea of the project, and `./prompt_files/user-stories.md` for the list of user stories that must be fully implemented for this project. All of the use cases for this project are found in the `UCs` subfolder, each named `UC-XX.md` for each numbered use case. The scenarios for these use casa are found in the `SCs` subfolder, each named `SC-XX.md`. The acceptance tests for these use cases are found in the `ACs` subfolder, each named `AT-XX.md`.

## Specify

/prompts:speckit.specify Each feature should come from a single user story. Each feature should have its own Git branch, following the naming convention as follows: `XXX-description-of-branch`, where XXX is the use case number. For each use case provided in the folders, please create the specification from the Use Case (in `UCs`) and the acceptance tests (in `ATs`). Please do this for UC-XX.

/prompts:speckit.clarify UC-XX. Please output your clarification questions, along with my answers, to the file `validations/clarifications.md` in the correct spot for this current use case. Please do it in the format:

```
## UC-XX

## Question 1: (question)

Options

#### My response: X

----------------------------------------
```

### The following was sent to my own GitHub Copilot agent to help me with validation.

```
For UC-XX, please check the following. You can find all the relevent files within a subfolder named `XXX-description-of-branch`, where XXX is the use case number. Then, following the pattern seen in `validations/specifications.md`, please write your own validations into the file for UC-XX. Once that is done, please respond to me here with your opinion of whether we are good to go onto the next step, or if the validation did not pass. If the validation did not pass, please tell me why, so I can rerun the correct prompts in speckit.

"confirm that spec.md repeats the information in the use cases, especially the flows, without making any changes beyond style and grammar. Changes made by the clarification questions are valid and can stay. Check that the functional requirements are congruent to the use case."
```

## Plan

/prompts:speckit.plan UC-XX

/prompts:speckit.checklist UC-XX. Please output any questions you ask, along with my answers, to the file `validations/checklists.md` in the correct spot for this current use case. Please do it in the format:

```
**Q1. question**

question options

**Q2. question**

question options

**Q3. question**

question options

...

#### My response: answers
```

Please analyze and go through the created checklist, and check off the items that are completed at this point. Please output this newly checked list to the correct spot for this use case in the file `validations/checklists.md`.

### The following were sent to my own GitHub Copilot agent to help me with validation.

```
For UC-XX, please check the following. You can find all the relevent files in a subfolder named `XXX-description-of-branch`, where XXX is the use case number. Then, following the pattern seen in `validations/checklists.md`, please write your own validations into the file for UC-XX. Once that is done, please respond to me here with your opinion of whether we are good to go onto the next step, or if the validation did not pass. If the validation did not pass, please tell me why, so I can rerun the correct prompts in speckit.

"For any checklist items not completed, record what they were and 
check that those items are necessary. Justify your answers."
```

### If checklist validation did not pass:

/prompts:speckit.specify UC-XX. It already exists, just has to be updated. Look at the unchecked items in the generated checklists, and resolve these issues in the spec. Then, re-check the checklists for me, and tell me whether all items are now checked. If they are, you are finished. If they are not all checked, please do this prompt recursively until successful. Please actually edit the checklist files, and put your fixes in the validation file, following the template shown in the other use cases. Do not overwrite the checklists there; append your analysis instead.

```
For UC-XX, please check the following. You can find all the relevent files in a subfolder named `XXX-description-of-branch`, where XXX is the use case number. Then, following the pattern seen in `validations/plans.md`, please write your own validations into the file for UC-XX. Once that is done, please respond to me here with your opinion of whether we are good to go onto the next step, or if the validation did not pass. If the validation did not pass, please tell me why, so I can rerun the correct prompts in speckit.

"After completing the checklist validation, check that the architectural 
decisions and tech stack in plan.md match your intent from the constitution. 
Check that data_model.md and interfaces in the ./contracts/ directory are 
congruent to the functional requirements in spec.md."
```
### If plan validation did not pass:

/prompts:speckit.plan UC-XX. It already exists, just needs to be updated. Please consider the following:

"whatever failed validation checks"

After fixing this, please add whether the gaps are fixed in `validations/plans.md`.

## Tasks

/prompts:speckit.tasks UC-XX

/prompts:speckit.analyze UC-XX. Please output all the results of this analysis into the correct spot in `validations/analyze.md`.

Please put the result of this analyze method into `validations/analyze.md` for the correct use case UC-XX.

### The following were sent to my own GitHub Copilot agent to help me with validation. I began using it for UC-03.

```
For UC-XX, please check the following. You can find all the relevent files within a subfolder named `XXX-description-of-branch`, where XXX is the use case number. Then, following the pattern seen in `validations/analyze.md`, please write your own validations into the file for UC-XX. Once that is done, please respond to me here with your opinion of whether we are good to go onto the next step, or if the validation did not pass. If the validation did not pass, please tell me why, so I can rerun the correct prompts in speckit.

"Analyze the analysis table as shown in `validations/analyze.md`, and determine whether any actions should be taken to resolve any issues identified for the given use case in `validations/analyze.md`. These actions can be rerunning /specify, /plan, and/or /tasks. Please justify your action choices using valid reasons deriving from the table. Please do not edit the table in the file. Please look at how other use cases were handled in the file as a guiding template for your analysis."
```

### If analyze validation did not pass:

Follow the recommended prompt actions in `validations/analyze.md` for UC-XX. Keep running the spec-kit commands defined as needed until the analyze report correctly fixes the discovered errors. Ensure you actually run /prompts:speckit.analyze to ensure all issues are resolved.

Please fix all the issues in the table, and put the resulting metrics in the correct spot for UC-XX in `validations/analyze.md`, following the template of the other use cases.


```
For UC-XX please check the following. You can find all the relevent files within a subfolder named `XXX-description-of-branch`, where XXX is the use case number. Then, following the pattern seen in tasks.md, please write your own validations into the file for UC-XX. Once that is done, please respond to me here with your opinion of whether we are good to go onto the next step, or if the validation did not pass. If the validation did not pass, please tell me why, so I can rerun the correct prompts in speckit. Look at what I did for my own analysis in the file, and use that as a style guide.

"After completing the analysis of the analyze table, check that there are no blocking dependencies within the task sequence in validations/tasks.md"
```

## Implementation

/prompts:speckit.implement UC-XX. Please implement what is detailed in the `XXX-branch-name` folder. Be sure to remember what is in the constitution, spec, plan, and tasks. In addition, please write unit and integration tests. These need to have a 100% branch coverage, and all must pass. Please implement the acceptance test suite in AT-XX as well, as automatic tests. When finished, let me run the test to save tokens.
