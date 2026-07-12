import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

content = content.replace("const {", "  const {")

# Find usePipeline call
# it looks like:
#  const {
#    uiState,
#    currentStage,
#    captions,
#    error,
#    videoFile,
#    stageVideo,
#    triggerPipeline,
#    updateSingleCaption,
#    resetPipeline,
#  } = usePipeline();
content = content.replace("= usePipeline();", "= usePipeline(user, projectTitle);")

with open('src/App.tsx', 'w') as f:
    f.write(content)
