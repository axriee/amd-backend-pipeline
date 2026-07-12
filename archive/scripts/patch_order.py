import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

# Extract the usePipeline block
pipeline_block_regex = r"  const \{\s*uiState,\s*currentStage,\s*captions,\s*error,\s*videoFile,\s*stageVideo,\s*triggerPipeline,\s*updateSingleCaption,\s*resetPipeline,\s*\} = usePipeline\(user, projectTitle\);"

pipeline_match = re.search(pipeline_block_regex, content)
pipeline_text = pipeline_match.group(0)

# Remove it from the current position
content = content.replace(pipeline_text, "")

# Find where state variables end (after authLoading and projectTitle etc)
insert_point = r"const \[isEditingTitle, setIsEditingTitle\] = useState\(false\);"

# Insert the pipeline text after it
content = content.replace(insert_point, insert_point + "\n" + pipeline_text)

with open('src/App.tsx', 'w') as f:
    f.write(content)
