import React from 'react'
import Webcam from 'react-webcam'

const WebcamComponent = React.forwardRef(({ audio, mirrored, screenshotFormat, imageSmoothing, videoConstraints }, ref) => {
  return (
    <div>
      <Webcam
        ref={ref}
        audio={audio}
        mirrored={mirrored}
        screenshotFormat={screenshotFormat}
        imageSmoothing={imageSmoothing}
        videoConstraints={videoConstraints}
        className="w-full h-full object-cover rounded-xl"
      />
    </div>
  )
})

WebcamComponent.displayName = 'WebcamComponent'

export default WebcamComponent