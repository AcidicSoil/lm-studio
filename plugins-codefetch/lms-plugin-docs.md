Project Structure:
├── 1_tools-provider
│   ├── custom-configuration.md
│   ├── handling-aborts.md
│   ├── index.md
│   ├── multiple-tools.md
│   ├── single-tool.md
│   └── status-reports-and-warnings.md
├── 2_prompt-preprocessor
│   ├── custom-configuration.md
│   ├── custom-status-report.md
│   ├── examples.md
│   ├── handling-aborts.md
│   └── index.md
├── 3_generator
│   ├── index.md
│   ├── text-only-generators.md
│   └── tool-calling-generators.md
├── 4_custom-configuration
│   ├── accessing-config.md
│   ├── config-ts.md
│   ├── defining-new-fields.md
│   └── index.md
├── 5_publish-plugins
│   └── index.md
├── codefetch
│   └── codebase.md
├── dependencies.md
└── index.md

dependencies.md

```
1 | ---
2 | title: "Using `npm` Dependencies"
3 | description: "How to use npm packages in LM Studio plugins"
4 | index: 6
5 | ---
6 |
7 | ```lms_private_beta
8 | Plugin support is currently in private beta. [Join the beta here](https://forms.gle/ZPfGLMvVC6DbSRQm9).
9 | ```
10 |
11 | ## Add dependencies to your plugin with `npm`
12 |
13 | LM Studio plugins supports `npm` packages. You can just install them using `npm install`.
14 |
15 | When the plugin is installed, LM Studio will automatically download all the required dependencies that are declared in `package.json` and `package-lock.json`. (The user does not need to have Node.js/npm installed.)
16 |
17 | ### `postinstall` scripts
18 |
19 | For safety reasons, we do **not** run `postinstall` scripts. Thus please make sure you are not using any npm packages that require postinstall scripts to work.
20 |
21 | ## Using Other Package Managers
22 |
23 | Since we rely on `package-lock.json`, lock files produced by other package managers will not work. Thus we recommend only using `npm` when developing LM Studio plugins.
```

index.md

```
1 | ---
2 | title: "Introduction to Plugins"
3 | description: "A brief introduction to making plugins for LM Studio using TypeScript."
4 | index: 1
5 | ---
6 |
7 | ```lms_private_beta
8 | Plugin support is currently in private beta. [Join the beta here](https://forms.gle/ZPfGLMvVC6DbSRQm9).
9 | ```
10 |
11 | Plugins extend LM Studio's functionality by providing "hook functions" that execute at specific points during operation.
12 |
13 | Plugins are currently written in JavaScript/TypeScript and run on Node.js v20.18.0. Python support is in development.
14 |
15 | ## Getting Started
16 |
17 | LM Studio includes Node.js, so no separate installation is required.
18 |
19 | ### Create a new plugin
20 |
21 | To create a new plugin, navigate to LM Studio... [TO BE CONTINUED]
22 |
23 | ### Run a plugin in development mode
24 |
25 | Once you've created a plugin, run this command in the plugin directory to start development mode:
26 |
27 | ```bash
28 | lms dev
29 | ```
30 |
31 | Your plugin will appear in LM Studio's plugin list. Development mode automatically rebuilds and reloads your plugin when you make code changes.
32 |
33 | You only need `lms dev` during development. When the plugin is installed, LM Studio automatically runs them as needed. Learn more about distributing and installing plugins in the [Sharing Plugins](./plugins/sharing) section.
34 |
35 | ## Next Steps
36 |
37 | - [Tools Providers](./plugins/tools-provider)
38 |
39 |   Give models extra capabilities by creating tools they can use during generation, like accessing external APIs or performing calculations.
40 |
41 | - [Prompt Preprocessors](./plugins/prompt-preprocessor)
42 |
43 |   Modify user input before it reaches the model - handle file uploads, inject context, or transform queries.
44 |
45 | - [Generators](./plugins/generator)
46 |
47 |   Create custom text generation sources that replace the local model, perfect for online model adapters.
48 |
49 | - [Custom Configurations](./plugins/custom-configuration)
50 |
51 |   Add configuration UIs so users can customize your plugin's behavior.
52 |
53 | - [Third-Party Dependencies](./plugins/dependencies)
54 |
55 |   Use npm packages to leverage existing libraries in your plugins.
56 |
57 | - [Sharing Plugins](./plugins/publish-plugins)
58 |
59 |   Package and share your plugins with the community.
```

1_tools-provider/custom-configuration.md

```
1 | ---
2 | title: "Custom Configuration"
3 | description: "Add custom configuration options to your tools provider"
4 | index: 5
5 | ---
6 |
7 | ```lms_private_beta
8 | Plugin support is currently in private beta. [Join the beta here](https://forms.gle/ZPfGLMvVC6DbSRQm9).
9 | ```
10 |
11 | You can add custom configuration options to your tools provider, so the user of plugin can customize the behavior without modifying the code.
12 |
13 | In the example below, we will ask the user to specify a folder name, and we will create files inside that folder within the working directory.
14 |
15 | First, add the config field to `config.ts`:
16 |
17 | ```lms_code_snippet
18 |   title: "src/config.ts"
19 |   variants:
20 |     TypeScript:
21 |       language: typescript
22 |       code: |
23 |         export const configSchematics = createConfigSchematics()
24 |           .field(
25 |             "folderName", // Key of the configuration field
26 |             "string", // Type of the configuration field
27 |             {
28 |               displayName: "Folder Name",
29 |               subtitle: "The name of the folder where files will be created.",
30 |             },
31 |             "default_folder", // Default value
32 |           )
33 |           .build();
34 | ```
35 |
36 | ```lms_info
37 | In this example, we added the field to `configSchematics`, which is the "per-chat" configuration. If you want to add a global configuration field that is shared across different chats, you should add it under the section `globalConfigSchematics` in the same file.
38 |
39 | Learn more about configurations in [Custom Configurations](../plugins/configurations).
40 | ```
41 |
42 | Then, modify the tools provider to use the configuration value:
43 |
44 | ```lms_code_snippet
45 |   title: "src/toolsProvider.ts"
46 |   variants:
47 |     TypeScript:
48 |       language: typescript
49 |       code: |
50 |         import { tool, Tool, ToolsProviderController } from "@lmstudio/sdk";
51 |         import { existsSync } from "fs";
52 |         import { mkdir, writeFile } from "fs/promises";
53 |         import { join } from "path";
54 |         import { z } from "zod";
55 |         import { configSchematics } from "./config";
56 |
57 |         export async function toolsProvider(ctl: ToolsProviderController) {
58 |           const tools: Tool[] = [];
59 |
60 |           const createFileTool = tool({
61 |             name: `create_file`,
62 |             description: "Create a file with the given name and content.",
63 |             parameters: { file_name: z.string(), content: z.string() },
64 |             implementation: async ({ file_name, content }) => {
65 |               // Read the config field
66 |               const folderName = ctl.getPluginConfig(configSchematics).get("folderName");
67 |               const folderPath = join(ctl.getWorkingDirectory(), folderName);
68 |
69 |               // Ensure the folder exists
70 |               await mkdir(folderPath, { recursive: true });
71 |
72 |               // Create the file
73 |               const filePath = join(folderPath, file_name);
74 |               if (existsSync(filePath)) {
75 |                 return "Error: File already exists.";
76 |               }
77 |               await writeFile(filePath, content, "utf-8");
78 |               return "File created.";
79 |             },
80 |           });
81 |           tools.push(createFileTool); // First tool
82 |
83 |           return tools; // Return the tools array
84 |         }
85 | ```
```

1_tools-provider/handling-aborts.md

```
1 | ---
2 | title: "Handling Aborts"
3 | description: "Gracefully handle user-aborted tool executions in your tools provider"
4 | index: 7
5 | ---
6 |
7 | ```lms_private_beta
8 | Plugin support is currently in private beta. [Join the beta here](https://forms.gle/ZPfGLMvVC6DbSRQm9).
9 | ```
10 |
11 | A prediction may be aborted by the user while your tool is still running. In such cases, you should handle the abort gracefully by handling the `AbortSignal` object passed as the second parameter to the tool's implementation function.
12 |
13 | ```lms_code_snippet
14 |   title: "src/toolsProvider.ts"
15 |   variants:
16 |     TypeScript:
17 |       language: typescript
18 |       code: |
19 |         import { tool, Tool, ToolsProviderController } from "@lmstudio/sdk";
20 |         import { z } from "zod";
21 |
22 |         export async function toolsProvider(ctl: ToolsProviderController) {
23 |           const tools: Tool[] = [];
24 |
25 |           const fetchTool = tool({
26 |             name: `fetch`,
27 |             description: "Fetch a URL using GET method.",
28 |             parameters: { url: z.string() },
29 |             implementation: async ({ url }, { signal }) => {
30 |               const response = await fetch(url, {
31 |                 method: "GET",
32 |                 signal, // <-- Here, we pass the signal to fetch to allow cancellation
33 |               });
34 |               if (!response.ok) {
35 |                 return `Error: Failed to fetch ${url}: ${response.statusText}`;
36 |               }
37 |               const data = await response.text();
38 |               return {
39 |                 status: response.status,
40 |                 headers: Object.fromEntries(response.headers.entries()),
41 |                 data: data.substring(0, 1000), // Limit to 1000 characters
42 |               };
43 |             },
44 |           });
45 |           tools.push(fetchTool);
46 |
47 |           return tools;
48 |         }
49 | ```
50 |
51 | You can learn more about `AbortSignal` in the [MDN documentation](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal).
```

1_tools-provider/index.md

```
1 | ---
2 | title: "Introduction"
3 | description: "Writing tools providers for LM Studio plugins using TypeScript"
4 | index: 1
5 | ---
6 |
7 | ```lms_private_beta
8 | Plugin support is currently in private beta. [Join the beta here](https://forms.gle/ZPfGLMvVC6DbSRQm9).
9 | ```
10 |
11 | Tools provider is a function that returns an array of tools that the model can use during generation.
12 |
13 | ## Examples
14 |
15 | The following are some plugins that make use of tools providers:
16 |
17 | - [lmstudio/wikipedia](https://lmstudio.ai/lmstudio/wikipedia)
18 |
19 |   Gives the LLM tools to search and read Wikipedia articles.
20 |
21 | - [lmstudio/js-code-sandbox](https://lmstudio.ai/lmstudio/js-code-sandbox)
22 |
23 |   Gives the LLM tools to run JavaScript/TypeScript code in a sandbox environment using [deno](https://deno.com/).
24 |
25 | - [lmstudio/dice](https://lmstudio.ai/lmstudio/dice)
26 |
27 |   Allows the LLM to generate random numbers using "dice".
```

1_tools-provider/multiple-tools.md

```
1 | ---
2 | title: "Multiple Tools"
3 | +description: "Define and use multiple tools in your tools provider"
4 | index: 4
5 | ---
6 |
7 | ```lms_private_beta
8 | Plugin support is currently in private beta. [Join the beta here](https://forms.gle/ZPfGLMvVC6DbSRQm9).
9 | ```
10 |
11 | A tools provider can define multiple tools for the model to use. Simply create additional tool instances and add them to the tools array.
12 |
13 | In the example below, we add a second tool to read the content of a file:
14 |
15 | ```lms_code_snippet
16 |   title: "src/toolsProvider.ts"
17 |   variants:
18 |     TypeScript:
19 |       language: typescript
20 |       code: |
21 |         import { tool, Tool, ToolsProviderController } from "@lmstudio/sdk";
22 |         import { z } from "zod";
23 |         import { existsSync } from "fs";
24 |         import { readFile, writeFile } from "fs/promises";
25 |         import { join } from "path";
26 |
27 |         export async function toolsProvider(ctl: ToolsProviderController) {
28 |           const tools: Tool[] = [];
29 |
30 |           const createFileTool = tool({
31 |             name: `create_file`,
32 |             description: "Create a file with the given name and content.",
33 |             parameters: { file_name: z.string(), content: z.string() },
34 |             implementation: async ({ file_name, content }) => {
35 |               const filePath = join(ctl.getWorkingDirectory(), file_name);
36 |               if (existsSync(filePath)) {
37 |                 return "Error: File already exists.";
38 |               }
39 |               await writeFile(filePath, content, "utf-8");
40 |               return "File created.";
41 |             },
42 |           });
43 |           tools.push(createFileTool); // First tool
44 |
45 |           const readFileTool = tool({
46 |             name: `read_file`,
47 |             description: "Read the content of a file with the given name.",
48 |             parameters: { file_name: z.string() },
49 |             implementation: async ({ file_name }) => {
50 |               const filePath = join(ctl.getWorkingDirectory(), file_name);
51 |               if (!existsSync(filePath)) {
52 |                 return "Error: File does not exist.";
53 |               }
54 |               const content = await readFile(filePath, "utf-8");
55 |               return content;
56 |             },
57 |           });
58 |           tools.push(readFileTool); // Second tool
59 |
60 |           return tools; // Return the tools array
61 |         }
62 | ```
```

1_tools-provider/single-tool.md

```
1 | ---
2 | title: "Single Tool"
3 | +description: "Set up a tools provider with a single tool in your LM Studio plugin"
4 | index: 3
5 | ---
6 |
7 | ```lms_private_beta
8 | Plugin support is currently in private beta. [Join the beta here](https://forms.gle/ZPfGLMvVC6DbSRQm9).
9 | ```
10 |
11 | To setup a tools provider, first create the a file `toolsProvider.ts` in your plugin's `src` directory:
12 |
13 | ```lms_code_snippet
14 |   title: "src/toolsProvider.ts"
15 |   variants:
16 |     TypeScript:
17 |       language: typescript
18 |       code: |
19 |         import { tool, Tool, ToolsProviderController } from "@lmstudio/sdk";
20 |         import { z } from "zod";
21 |         import { existsSync } from "fs";
22 |         import { writeFile } from "fs/promises";
23 |         import { join } from "path";
24 |
25 |         export async function toolsProvider(ctl: ToolsProviderController) {
26 |           const tools: Tool[] = [];
27 |
28 |           const createFileTool = tool({
29 |             // Name of the tool, this will be passed to the model. Aim for concise, descriptive names
30 |             name: `create_file`,
31 |             // Your description here, more details will help the model to understand when to use the tool
32 |             description: "Create a file with the given name and content.",
33 |             parameters: { file_name: z.string(), content: z.string() },
34 |             implementation: async ({ file_name, content }) => {
35 |               const filePath = join(ctl.getWorkingDirectory(), file_name);
36 |               if (existsSync(filePath)) {
37 |                 return "Error: File already exists.";
38 |               }
39 |               await writeFile(filePath, content, "utf-8");
40 |               return "File created.";
41 |             },
42 |           });
43 |           tools.push(createFileTool);
44 |
45 |           return tools;
46 |         }
47 | ```
48 |
49 | The above tools provider defines a single tool called `create_file` that allows the model to create a file with a specified name and content inside the working directory. You can learn more about defining tools in [Tool Definition](../agent/tools).
50 |
51 | Then register the tools provider in your plugin's `index.ts`:
52 |
53 | ```lms_code_snippet
54 |   title: "src/index.ts"
55 |   variants:
56 |     TypeScript:
57 |       language: typescript
58 |       code: |
59 |         // ... other imports ...
60 |         import { toolsProvider } from "./toolsProvider";
61 |
62 |         export async function main(context: PluginContext) {
63 |           // ... other plugin setup code ...
64 |
65 |           // Register the tools provider.
66 |           context.withToolsProvider(toolsProvider); // <-- Register the tools provider
67 |
68 |           // ... other plugin setup code ...
69 |         }
70 | ```
71 |
72 | Now, you can try to ask the LLM to create a file, and it should be able to do so using the tool you just created.
73 |
74 | ## Tips
75 |
76 | - **Use Descriptive Names and Descriptions**: When defining tools, use descriptive names and detailed descriptions. This helps the model understand when and how to use each tool effectively.
77 | - **Return Errors as Strings**: Sometimes, the model may make a mistake when calling a tool. In such cases, you can return an error message as a string. In most cases, the model will try to correct itself and call the tool again with the correct parameters.
```

1_tools-provider/status-reports-and-warnings.md

```
1 | ---
2 | title: "Status Reports & Warnings"
3 | +description: "Report status updates and warnings during tool execution in your tools provider"
4 | index: 6
5 | ---
6 |
7 | ```lms_private_beta
8 | Plugin support is currently in private beta. [Join the beta here](https://forms.gle/ZPfGLMvVC6DbSRQm9).
9 | ```
10 |
11 | Sometimes, a tool may take a long time to execute. In such cases, it will be helpful to provide status updates, so the user knows what is happening. In order times, you may want to warn the user about potential issues.
12 |
13 | You can use `status` and `warn` methods on the second parameter of the tool's implementation function to send status updates and warnings.
14 |
15 | The following example shows how to implement a tool that waits for a specified number of seconds, providing status updates and warnings if the wait time exceeds 10 seconds:
16 |
17 | ```lms_code_snippet
18 |   title: "src/toolsProvider.ts"
19 |   variants:
20 |     TypeScript:
21 |       language: typescript
22 |       code: |
23 |         import { tool, Tool, ToolsProviderController } from "@lmstudio/sdk";
24 |         import { z } from "zod";
25 |
26 |         export async function toolsProvider(ctl: ToolsProviderController) {
27 |           const tools: Tool[] = [];
28 |
29 |           const waitTool = tool({
30 |             name: `wait`,
31 |             description: "Wait for a specified number of seconds.",
32 |             parameters: { seconds: z.number().min(1) },
33 |             implementation: async ({ seconds }, { status, warn }) => {
34 |               if (seconds > 10) {
35 |                 warn("The model asks to wait for more than 10 seconds.");
36 |               }
37 |               for (let i = 0; i < seconds; i++) {
38 |                 status(`Waiting... ${i + 1}/${seconds} seconds`);
39 |                 await new Promise((resolve) => setTimeout(resolve, 1000));
40 |               }
41 |             },
42 |           });
43 |           tools.push(waitTool);
44 |
45 |           return tools; // Return the tools array
46 |         }
47 | ```
48 |
49 | Note status updates and warnings are only visible to the user. If you want the model to also see those messages, you should return them as part of the tool's return value.
50 |
51 | ## Handling Aborts
52 |
53 | A prediction may be aborted by the user while your tool is still running. In such cases, you should handle the abort gracefully by handling the `AbortSignal` object passed as the second parameter to the tool's implementation function.
54 |
55 | ```lms_code_snippet
56 |   title: "src/toolsProvider.ts"
57 |   variants:
58 |     TypeScript:
59 |       language: typescript
60 |       code: |
61 |         import { tool, Tool, ToolsProviderController } from "@lmstudio/sdk";
62 |         import { z } from "zod";
63 |
64 |         export async function toolsProvider(ctl: ToolsProviderController) {
65 |           const tools: Tool[] = [];
66 |
67 |           const fetchTool = tool({
68 |             name: `fetch`,
69 |             description: "Fetch a URL using GET method.",
70 |             parameters: { url: z.string() },
71 |             implementation: async ({ url }, { signal }) => {
72 |               const response = await fetch(url, {
73 |                 method: "GET",
74 |                 signal, // <-- Here, we pass the signal to fetch to allow cancellation
75 |               });
76 |               if (!response.ok) {
77 |                 return `Error: Failed to fetch ${url}: ${response.statusText}`;
78 |               }
79 |               const data = await response.text();
80 |               return {
81 |                 status: response.status,
82 |                 headers: Object.fromEntries(response.headers.entries()),
83 |                 data: data.substring(0, 1000), // Limit to 1000 characters
84 |               };
85 |             },
86 |           });
87 |           tools.push(fetchTool);
88 |
89 |           return tools;
90 |         }
91 | ```
92 |
93 | You can learn more about `AbortSignal` in the [MDN documentation](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal).
```

2_prompt-preprocessor/custom-configuration.md

```
1 | ---
2 | title: "Custom Configuration"
3 | +description: "Access custom configuration options in your prompt preprocessor"
4 | index: 3
5 | ---
6 |
7 | ```lms_private_beta
8 | Plugin support is currently in private beta. [Join the beta here](https://forms.gle/ZPfGLMvVC6DbSRQm9).
9 | ```
10 |
11 | You can access custom configurations via `ctl.getPluginConfig` and `ctl.getGlobalPluginConfig`. See [Custom Configurations](./configurations) for more details.
12 |
13 | The following is an example of how you can make the `specialInstructions` and `triggerWord` configurable:
14 |
15 | First, add the config field to `config.ts`:
16 |
17 | ```lms_code_snippet
18 |   title: "src/config.ts"
19 |   variants:
20 |     TypeScript:
21 |       language: typescript
22 |       code: |
23 |         import { createConfigSchematics } from "@lmstudio/sdk";
24 |         export const configSchematics = createConfigSchematics()
25 |           .field(
26 |             "specialInstructions",
27 |             "string",
28 |             {
29 |               displayName: "Special Instructions",
30 |               subtitle: "Special instructions to be injected when the trigger word is found.",
31 |             },
32 |             "Here is some default special instructions.",
33 |           )
34 |           .field(
35 |             "triggerWord",
36 |             "string",
37 |             {
38 |               displayName: "Trigger Word",
39 |               subtitle: "The word that will trigger the special instructions.",
40 |             },
41 |             "@init",
42 |           )
43 |           .build();
44 | ```
45 |
46 | ```lms_info
47 | In this example, we added the field to `configSchematics`, which is the "per-chat" configuration. If you want to add a global configuration field that is shared across different chats, you should add it under the section `globalConfigSchematics` in the same file.
48 |
49 | Learn more about configurations in [Custom Configurations](../plugins/configurations).
50 | ```
51 |
52 | Then, modify the prompt preprocessor to use the configuration:
53 |
54 | ```lms_code_snippet
55 |   title: "src/promptPreprocessor.ts"
56 |   variants:
57 |     TypeScript:
58 |       language: typescript
59 |       code: |
60 |         import { type PromptPreprocessorController, type ChatMessage } from "@lmstudio/sdk";
61 |         import { configSchematics } from "./config";
62 |
63 |         export async function preprocess(ctl: PromptPreprocessorController, userMessage: ChatMessage) {
64 |           const textContent = userMessage.getText();
65 |           const pluginConfig = ctl.getPluginConfig(configSchematics);
66 |
67 |           const triggerWord = pluginConfig.get("triggerWord");
68 |           const specialInstructions = pluginConfig.get("specialInstructions");
69 |
70 |           const transformed = textContent.replaceAll(triggerWord, specialInstructions);
71 |           return transformed;
72 |         }
73 | ```
```

2_prompt-preprocessor/custom-status-report.md

```
1 | ---
2 | title: "Custom Status Report"
3 | +description: "Report status updates during prompt preprocessing in your prompt preprocessor"
4 | index: 4
5 | ---
6 |
7 | ```lms_private_beta
8 | Plugin support is currently in private beta. [Join the beta here](https://forms.gle/ZPfGLMvVC6DbSRQm9).
9 | ```
10 |
11 | Depending on the task, the prompt preprocessor may take some time to complete, for example, it may need to fetch some data from the internet or perform some heavy computation. In such cases, you can report the status of the preprocessing using `ctl.setStatus`.
12 |
13 | ```lms_code_snippet
14 |   title: "src/promptPreprocessor.ts"
15 |   variants:
16 |     TypeScript:
17 |       language: typescript
18 |       code: |
19 |         const status = ctl.createStatus({
20 |           status: "loading",
21 |           text: "Preprocessing.",
22 |         });
23 | ```
24 |
25 | You can update the status at any time by calling `status.setState`.
26 |
27 | ```lms_code_snippet
28 |   title: "src/promptPreprocessor.ts"
29 |   variants:
30 |     TypeScript:
31 |       language: typescript
32 |       code: |
33 |         status.setState({
34 |           status: "done",
35 |           text: "Preprocessing done.",
36 |         })
37 | ```
38 |
39 | You can even add sub status to the status:
40 |
41 | ```lms_code_snippet
42 |   title: "src/promptPreprocessor.ts"
43 |   variants:
44 |     TypeScript:
45 |       language: typescript
46 |       code: |
47 |         const subStatus = status.addSubStatus({
48 |           status: "loading",
49 |           text: "I am a sub status."
50 |         });
51 | ```
```

2_prompt-preprocessor/examples.md

```
1 | ---
2 | title: "Examples"
3 | +description: "Example prompt preprocessors for LM Studio plugins"
4 | index: 2
5 | ---
6 |
7 | ```lms_private_beta
8 | Plugin support is currently in private beta. [Join the beta here](https://forms.gle/ZPfGLMvVC6DbSRQm9).
9 | ```
10 |
11 | ### Example: Inject Current Time
12 |
13 | The following is an example preprocessor that injects the current time before each user message.
14 |
15 | ```lms_code_snippet
16 |   title: "src/promptPreprocessor.ts"
17 |   variants:
18 |     TypeScript:
19 |       language: typescript
20 |       code: |
21 |         import { type PromptPreprocessorController, type ChatMessage } from "@lmstudio/sdk";
22 |         export async function preprocess(ctl: PromptPreprocessorController, userMessage: ChatMessage) {
23 |           const textContent = userMessage.getText();
24 |           const transformed = `Current time: ${new Date().toString()}\n\n${textContent}`;
25 |           return transformed;
26 |         }
27 | ```
28 |
29 | ### Example: Replace Trigger Words
30 |
31 | Another example you can do it with simple text only processing is by replacing certain trigger words. For example, you can replace a `@init` trigger with a special initialization message.
32 |
33 | ```lms_code_snippet
34 |   title: "src/promptPreprocessor.ts"
35 |   variants:
36 |     TypeScript:
37 |       language: typescript
38 |       code: |
39 |         import { type PromptPreprocessorController, type ChatMessage, text } from "@lmstudio/sdk";
40 |
41 |         const mySpecialInstructions = text`
42 |           Here are some special instructions...
43 |         `;
44 |
45 |         export async function preprocess(ctl: PromptPreprocessorController, userMessage: ChatMessage) {
46 |           const textContent = userMessage.getText();
47 |           const transformed = textContent.replaceAll("@init", mySpecialInstructions);
48 |           return transformed;
49 |         }
50 | ```
```

2_prompt-preprocessor/handling-aborts.md

```
1 | ---
2 | title: "Handling Aborts"
3 | +description: "Gracefully handle user-aborted generations in your prompt preprocessor"
4 | index: 5
5 | ---
6 |
7 | ```lms_private_beta
8 | Plugin support is currently in private beta. [Join the beta here](https://forms.gle/ZPfGLMvVC6DbSRQm9).
9 | ```
10 |
11 | A prediction may be aborted by the user while your generator is still running. In such cases, you should handle the abort gracefully by handling the `ctl.abortSignal`.
12 |
13 | You can learn more about `AbortSignal` in the [MDN documentation](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal).
```

2_prompt-preprocessor/index.md

```
1 | ---
2 | title: "Introduction"
3 | description: "Writing prompt preprocessors for LM Studio plugins using TypeScript"
4 | index: 1
5 | ---
6 |
7 | ```lms_private_beta
8 | Plugin support is currently in private beta. [Join the beta here](https://forms.gle/ZPfGLMvVC6DbSRQm9).
9 | ```
10 |
11 | Prompt Preprocessor is a function that is called upon the user hitting the "Send" button. It receives the user input and can modify it before it reaches the model. If multiple prompt preprocessors are registered, they will be chained together, with each one receiving the output of the previous one.
12 |
13 | The modified result will be saved in the chat history, meaning that even if your plugin is disabled afterwards, the modified input will still be used.
14 |
15 | Prompt preprocessors will only be triggered for the current user input. It will not be triggered for previous messages in the chat history even if they were not preprocessed.
16 |
17 | Prompt preprocessors takes in a `ctl` object for controlling the preprocessing and a `userMessage` it needs to preprocess. It returns either a string or a message object which will replace the user message.
18 |
19 | ### Examples
20 |
21 | The following are some plugins that make use of prompt preprocessors:
22 |
23 | - [lmstudio/rag-v1](https://lmstudio.ai/lmstudio/rag-v1)
24 |
25 |   Retrieval Augmented Generation (RAG) for LM Studio. This is the plugin that gives document handling capabilities to LM Studio.
```

3_generator/index.md

```
1 | ---
2 | title: "Introduction"
3 | description: "Writing generators for LM Studio plugins using TypeScript"
4 | index: 1
5 | ---
6 |
7 | ```lms_private_beta
8 | Plugin support is currently in private beta. [Join the beta here](https://forms.gle/ZPfGLMvVC6DbSRQm9).
9 | ```
10 |
11 | Generators are replacement for local LLMs. They act like a token source. When a plugin with a generator is used, LM Studio will no longer use the local model to generate text. The generator will be used instead.
12 |
13 | Generators are useful for implementing adapters for external models, such as using a remote LM Studio instance or other online models.
14 |
15 | If a plugin contains a generator, it will no longer show up in the plugins list. Instead, it will show up in the model dropdown and act as a model. If your plugins contains [Tools Provider](./tools-providers.md) or [Prompt Preprocessor](./prompt-preprocessors.md), they will be used when your generator is being selected.
16 |
17 | ## Examples
18 |
19 | The following are some plugins that make use of generators:
20 |
21 | - [lmstudio/remote-lmstudio](https://lmstudio.ai/lmstudio/remote-lmstudio)
22 |
23 |   Basic support for using a remote LM Studio instance to generate text.
24 |
25 | - [lmstudio/openai-compat-endpoint](https://lmstudio.ai/lmstudio/openai-compat-endpoint)
26 |
27 |   Use any OpenAI-compatible API in LM Studio.
```

3_generator/text-only-generators.md

```
1 | ---
2 | title: "Text-only Generators"
3 | +description: "Create text-only generators for LM Studio plugins using TypeScript"
4 | index: 2
5 | ---
6 |
7 | ```lms_private_beta
8 | Plugin support is currently in private beta. [Join the beta here](https://forms.gle/ZPfGLMvVC6DbSRQm9).
9 | ```
10 |
11 | Generators take in the the generator controller and the current conversation state, start the generation, and then report the generated text using the `ctl.fragmentGenerated` method.
12 |
13 | The following is an example of a simple generator that echos back the last user message with 200 ms delay between each word:
14 |
15 | ```lms_code_snippet
16 |   title: "src/toolsProvider.ts"
17 |   variants:
18 |     TypeScript:
19 |       language: typescript
20 |       code: |
21 |         import { Chat, GeneratorController } from "@lmstudio/sdk";
22 |
23 |         export async function generate(ctl: GeneratorController, chat: Chat) {
24 |           // Just echo back the last message
25 |           const lastMessage = chat.at(-1).getText();
26 |           // Split the last message into words
27 |           const words = lastMessage.split(/(?= )/);
28 |           for (const word of words) {
29 |             ctl.fragmentGenerated(word); // Send each word as a fragment
30 |             ctl.abortSignal.throwIfAborted(); // Allow for cancellation
31 |             await new Promise((resolve) => setTimeout(resolve, 200)); // Simulate some processing time
32 |           }
33 |         }
34 | ```
35 |
36 | ## Custom Configurations
37 |
38 | You can access custom configurations via `ctl.getPluginConfig` and `ctl.getGlobalPluginConfig`. See [Custom Configurations](./configurations) for more details.
39 |
40 | ## Handling Aborts
41 |
42 | A prediction may be aborted by the user while your generator is still running. In such cases, you should handle the abort gracefully by handling the `ctl.abortSignal`.
43 |
44 | You can learn more about `AbortSignal` in the [MDN documentation](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal).
```

3_generator/tool-calling-generators.md

```
1 | ---
2 | title: "Tool calling generators"
3 | +description: "Implement generators that can call tools in your LM Studio plugin"
4 | index: 3
5 | ---
6 |
7 | ```lms_private_beta
8 | Plugin support is currently in private beta. [Join the beta here](https://forms.gle/ZPfGLMvVC6DbSRQm9).
9 | ```
10 |
11 | To enable tool use, it is slightly more involved. To see a comprehensive example that adapts OpenAI API, see the [openai-compat-endpoint plugin](https://lmstudio.ai/lmstudio/openai-compat-endpoint).
12 |
13 | You can read the definition of tools available using `ctl.getToolDefinitions()`. For example, if you are making an online model adapter, you need to pass the tool definition to the model.
14 |
15 | Once the model starts to make tool calls, you need to tell LM Studio about those calls.
16 |
17 | Use `ctl.toolCallGenerationStarted` to report the start of a tool call generation (i.e. the model starts to generate a tool call).
18 |
19 | Use `ctl.toolCallGenerationEnded` to report a successful generation of a tool call or use `ctl.toolCallGenerationFailed` to report a failed generation of a tool call.
20 |
21 | Optionally, you can also `ctl.toolCallGenerationNameReceived` to eagerly report the name of the tool being called once that is available. You can also use `ctl.toolCallGenerationArgumentFragmentGenerated` to report fragments of the tool call arguments as they are generated. These two methods are useful for providing better user experience, but are not strictly necessary.
22 |
23 | Overall, your generator must call these ctl methods in the following order:
24 |
25 | 1. 0 - N calls to `ctl.fragmentGenerated` to report the generated non-tool-call text fragments.
26 | 2. For each tool call:
27 |    1. Call `ctl.toolCallGenerationStarted` to indicate the start of a tool call generation.
28 |    2. (Optionally) Call `ctl.toolCallGenerationNameReceived` to report the name of the tool being called.
29 |    3. (Optionally) Call any times of `ctl.toolCallGenerationArgumentFragmentGenerated` to report the generated fragments of the tool call arguments.
30 |    4. Call either `ctl.toolCallGenerationEnded` to report a successful generation of the tool call or `ctl.toolCallGenerationFailed` to report a failed generation of the tool call.
31 |    5. If the model generates more text between/after the tool call, 0 - N calls to `ctl.fragmentGenerated` to report the generated non-tool-call text fragments. (This should not happen normally, but it is technically possible for some smaller models to do this. **Critically: this is not the same as model receiving the tool results and continuing the conversation. This is just model refusing to stop talking after made a tool request - the tool result is not available to the model yet.** When multi-round prediction happens, i.e. the model actually receives the tool call, your generator function will be called again with the updated conversation state.)
32 |
33 | Some API formats may report the tool name together with the beginning of the tool call generation, in which case you can call `ctl.toolCallGenerationNameReceived` immediately after `ctl.toolCallGenerationStarted`.
34 |
35 | Some API formats may not have incremental tool call updates (i.e. the entire tool call request is given at once), in which case you can just call `ctl.toolCallGenerationStarted` then immediately `ctl.toolCallGenerationEnded`.
```

4_custom-configuration/accessing-config.md

```
1 | ---
2 | title: "Accessing Configuration"
3 | +description: "Access custom configuration options in your LM Studio plugin"
4 | index: 3
5 | ---
6 |
7 | ```lms_private_beta
8 | Plugin support is currently in private beta. [Join the beta here](https://forms.gle/ZPfGLMvVC6DbSRQm9).
9 | ```
10 |
11 | You can access the configuration using the method `ctl.getPluginConfig(configSchematics)` and `ctl.getGlobalConfig(globalConfigSchematics)` respectively.
12 |
13 | For example, here is how to access the config within the promptPreprocessor:
14 |
15 | ```lms_code_snippet
16 |   title: "src/promptPreprocessor.ts"
17 |   variants:
18 |     TypeScript:
19 |       language: typescript
20 |       code: |
21 |         import { type PreprocessorController, type ChatMessage } from "@lmstudio/sdk";
22 |         import { configSchematics } from "./config";
23 |
24 |         export async function preprocess(ctl: PreprocessorController, userMessage: ChatMessage) {
25 |           const pluginConfig = ctl.getPluginConfig(configSchematics);
26 |           const myCustomField = pluginConfig.get("myCustomField");
27 |
28 |           const globalPluginConfig = ctl.getGlobalPluginConfig(configSchematics);
29 |           const globalMyCustomField = globalPluginConfig.get("myCustomField");
30 |
31 |           return (
32 |             `${userMessage.getText()},` +
33 |             `myCustomField: ${myCustomField}, ` +
34 |             `globalMyCustomField: ${globalMyCustomField}`
35 |           );
36 |         }
37 | ```
```

4_custom-configuration/config-ts.md

```
1 | ---
2 | title: "`config.ts` File"
3 | +description: "Define custom configuration options for your LM Studio plugin in config.ts"
4 | index: 2
5 | ---
6 |
7 | ```lms_private_beta
8 | Plugin support is currently in private beta. [Join the beta here](https://forms.gle/ZPfGLMvVC6DbSRQm9).
9 | ```
10 |
11 | By default, the plugin scaffold will create a `config.ts` file in the `src/` directory which will contain the schematics of the configurations. If the files does not exist, you can create it manually:
12 |
13 | ```lms_code_snippet
14 |   title: "src/toolsProvider.ts"
15 |   variants:
16 |     TypeScript:
17 |       language: typescript
18 |       code: |
19 |         import { createConfigSchematics } from "@lmstudio/sdk";
20 |
21 |         export const configSchematics = createConfigSchematics()
22 |           .field(
23 |             "myCustomField", // The key of the field.
24 |             "numeric", // Type of the field.
25 |             // Options for the field. Different field types will have different options.
26 |             {
27 |               displayName: "My Custom Field",
28 |               hint: "This is my custom field. Doesn't do anything special.",
29 |               slider: { min: 0, max: 100, step: 1 }, // Add a slider to the field.
30 |             },
31 |             80, // Default Value
32 |           )
33 |           // You can add more fields by chaining the field method.
34 |           // For example:
35 |           //   .field("anotherField", ...)
36 |           .build();
37 |
38 |         export const globalConfigSchematics = createConfigSchematics()
39 |           .field(
40 |             "myGlobalCustomField", // The key of the field.
41 |             "string",
42 |             {
43 |               displayName: "My Global Custom Field",
44 |               hint: "This is my global custom field. Doesn't do anything special.",
45 |             },
46 |             "default value", // Default Value
47 |           )
48 |           // You can add more fields by chaining the field method.
49 |           // For example:
50 |           //  .field("anotherGlobalField", ...)
51 |           .build();
52 | ```
53 |
54 | If you've added your config schematics manual, you will also need to register the configurations in your plugin's `index.ts` file.
55 |
56 | This is done by calling `context.withConfigSchematics(configSchematics)` and `context.withGlobalConfigSchematics(globalConfigSchematics)` in the `main` function of your plugin.
57 |
58 | ```lms_code_snippet
59 |   title: "src/index.ts"
60 |   variants:
61 |     TypeScript:
62 |       language: typescript
63 |       code: |
64 |         // ... other imports ...
65 |         import { toolsProvider } from "./toolsProvider";
66 |
67 |         export async function main(context: PluginContext) {
68 |           // ... other plugin setup code ...
69 |
70 |           // Register the configuration schematics.
71 |           context.withConfigSchematics(configSchematics);
72 |           // Register the global configuration schematics.
73 |           context.withGlobalConfigSchematics(globalConfigSchematics);
74 |
75 |           // ... other plugin setup code ...
76 |         }
77 | ```
```

4_custom-configuration/defining-new-fields.md

```
1 | ---
2 | title: "Defining New Fields"
3 | +description: "Define new configuration fields for your LM Studio plugin"
4 | index: 4
5 | ---
6 |
7 | ```lms_private_beta
8 | Plugin support is currently in private beta. [Join the beta here](https://forms.gle/ZPfGLMvVC6DbSRQm9).
9 | ```
10 |
11 | We support the following field types:
12 |
13 | - `string`: A text input field.
14 |
15 |   ```lms_code_snippet
16 |     variants:
17 |       TypeScript:
18 |         language: typescript
19 |         code: |
20 |           // ... other fields ...
21 |           .field(
22 |             "stringField", // The key of the field.
23 |             "string", // Type of the field.
24 |             {
25 |               displayName: "A string field",
26 |               subtitle: "Subtitle", // Optional subtitle for the field. (Show below the field)
27 |               hint: "Hint", // Optional hint for the field. (Show on hover)
28 |               isParagraph: false, // Whether to show a large text input area for this field.
29 |               isProtected: false, // Whether the value should be obscured in the UI (e.g., for passwords).
30 |               placeholder: "Placeholder text", // Optional placeholder text for the field.
31 |             },
32 |             "default value", // Default Value
33 |           )
34 |           // ... other fields ...
35 |   ```
36 |
37 | - `numeric`: A number input field with optional validation and slider UI.
38 |
39 |   ```lms_code_snippet
40 |     variants:
41 |       TypeScript:
42 |         language: typescript
43 |         code: |
44 |           // ... other fields ...
45 |           .field(
46 |             "numberField", // The key of the field.
47 |             "numeric", // Type of the field.
48 |             {
49 |               displayName: "A number field",
50 |               subtitle: "Subtitle for", // Optional subtitle for the field. (Show below the field)
51 |               hint: "Hint for number field", // Optional hint for the field. (Show on hover)
52 |               int: false, // Whether the field should accept only integer values.
53 |               min: 0, // Minimum value for the field.
54 |               max: 100, // Maximum value for the field.
55 |               slider: {
56 |                 // If present, configurations for the slider UI
57 |                 min: 0, // Minimum value for the slider.
58 |                 max: 100, // Maximum value for the slider.
59 |                 step: 1, // Step value for the slider.
60 |               },
61 |             },
62 |             42, // Default Value
63 |           )
64 |           // ... other fields ...
65 |   ```
66 |
67 | - `boolean`: A checkbox or toggle input field.
68 |
69 |   ```lms_code_snippet
70 |     variants:
71 |       TypeScript:
72 |         language: typescript
73 |         code: |
74 |           // ... other fields ...
75 |           .field(
76 |             "booleanField", // The key of the field.
77 |             "boolean", // Type of the field.
78 |             {
79 |               displayName: "A boolean field",
80 |               subtitle: "Subtitle", // Optional subtitle for the field. (Show below the field)
81 |               hint: "Hint", // Optional hint for the field. (Show on hover)
82 |             },
83 |             true, // Default Value
84 |           )
85 |           // ... other fields ...
86 |   ```
87 |
88 | - `stringArray`: An array of string values with configurable constraints.
89 |
90 |   ```lms_code_snippet
91 |     variants:
92 |       TypeScript:
93 |         language: typescript
94 |         code: |
95 |           // ... other fields ...
96 |           .field(
97 |             "stringArrayField",
98 |             "stringArray",
99 |             {
100 |               displayName: "A string array field",
101 |               subtitle: "Subtitle", // Optional subtitle for the field. (Show below the field)
102 |               hint: "Hint", // Optional hint for the field. (Show on hover)
103 |               allowEmptyStrings: true, // Whether to allow empty strings in the array.
104 |               maxNumItems: 5, // Maximum number of items in the array.
105 |             },
106 |             ["default", "values"], // Default Value
107 |           )
108 |           // ... other fields ...
109 |   ```
110 |
111 | - `select`: A dropdown selection field with predefined options.
112 |
113 |   ```lms_code_snippet
114 |     variants:
115 |       TypeScript:
116 |         language: typescript
117 |         code: |
118 |           // ... other fields ...
119 |           .field(
120 |             "selectField",
121 |             "select",
122 |             {
123 |               displayName: "A select field",
124 |               options: [
125 |                 { value: "option1", displayName: "Option 1" },
126 |                 { value: "option2", displayName: "Option 2" },
127 |                 { value: "option3", displayName: "Option 3" },
128 |               ],
129 |               subtitle: "Subtitle", // Optional subtitle for the field. (Show below the field)
130 |               hint: "Hint", // Optional hint for the field. (Show on hover)
131 |             },
132 |             "option1", // Default Value
133 |           )
134 |           // ... other fields ...
135 |   ```
```

4_custom-configuration/index.md

```
1 | ---
2 | title: "Introduction"
3 | description: "Add custom configurations to LM Studio plugins using TypeScript"
4 | index: 1
5 | ---
6 |
7 | ```lms_private_beta
8 | Plugin support is currently in private beta. [Join the beta here](https://forms.gle/ZPfGLMvVC6DbSRQm9).
9 | ```
10 |
11 | LM Studio plugins support custom configurations. That is, you can define a configuration schema and LM Studio will present a UI to the user so they can configure your plugin without having to edit any code.
12 |
13 | There are two types of configurations:
14 |
15 | - **Per-chat configuration**: tied to a specific chat. Different chats can have different configurations. Most configurations that affects the behavior of the plugin should be of this type.
16 | - **Global configuration**: apply to _all_ chats and are shared across the application. This is useful for global settings such as API keys.
17 |
18 | ## Types of Configurations
19 |
20 | You can define configurations in TypeScript using the `createConfigSchematics` function from the `@lmstudio/sdk` package. This function allows you to define fields with various types and options.
21 |
22 | Supported types include:
23 |
24 | - `string`: A text input field.
25 | - `numeric`: A number input field with optional validation and slider UI.
26 | - `boolean`: A checkbox or toggle input field.
27 | - `stringArray`: An array of string values with configurable constraints.
28 | - `select`: A dropdown selection field with predefined options.
29 |
30 | See the [Defining New Fields](./custom-configuration/defining-new-fields) section for more details on how to define these fields.
31 |
32 | ## Examples
33 |
34 | The following are some plugins that make use of custom configurations
35 |
36 | - [lmstudio/wikipedia](https://lmstudio.ai/lmstudio/wikipedia)
37 |
38 |   Gives the LLM tools to search and read Wikipedia articles.
39 |
40 | - [lmstudio/openai-compat-endpoint](https://lmstudio.ai/lmstudio/openai-compat-endpoint)
41 |
42 |   Use any OpenAI-compatible API in LM Studio.
```

5_publish-plugins/index.md

```
1 | ---
2 | title: "Sharing Plugins"
3 | description: "How to publish your LM Studio plugins so they can be used by others"
4 | index: 7
5 | ---
6 |
7 | ```lms_private_beta
8 | Plugin support is currently in private beta. [Join the beta here](https://forms.gle/ZPfGLMvVC6DbSRQm9).
9 | ```
10 |
11 | To share publish your LM Studio plugin, open the plugin directory in a terminal and run:
12 |
13 | ```bash
14 | lms push
15 | ```
16 |
17 | This command will package your plugin and upload it to the LM Studio Hub. You can use this command to create new plugins or update existing ones.
18 |
19 | ### Changing Plugin Names
20 |
21 | If you wish to change the name of the plugin, you can do so by editing the `manifest.json` file in the root of your plugin directory. Look for the `name` field and update it to your desired plugin name. Note the `name` must be kebab-case.
22 |
23 | When you `lms push` the plugin, it will be treated as a new plugin if the name has changed. You can delete the old plugin from the LM Studio Hub if you no longer need it.
24 |
25 | ### Publishing Plugins to an Organization
26 |
27 | If you are in an organization and wish to publish the plugin to the organization, you can do so by editing the `manifest.json` file in the root of your plugin directory. Look for the `owner` field and set it to the name of your organization. When you run `lms push`, the plugin will be published to the organization instead of your personal account.
28 |
29 | ### Private Plugins
30 |
31 | If your account supports private plugins, you can publish your plugins privately by using the `--private` flag when running `lms push`:
32 |
33 | ```bash
34 | lms push --private
35 | ```
36 |
37 | Private artifact is in test. Get in touch if you are interested.
```
