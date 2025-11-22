import { useRef, useState, useEffect } from "react";
import "./index.css";
import WebcamComponent from "./components/WebcamComponent";

export default function PhotoBooth() {
  const webcamRef = useRef(null);
  const canvasRef = useRef(null);
  const isCapturingRef = useRef(false);
  const timerIntervalRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const recordedChunksRef = useRef([]);
  const [captures, setCaptures] = useState([]);
  const [countdown, setCountdown] = useState(0);
  const [isCountdownActive, setIsCountdownActive] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordedVideo, setRecordedVideo] = useState(null);
  const [settings, setSettings] = useState({
    mirrored: true,
    screenshotFormat: "image/jpeg",
    imageSmoothing: true,
  });

  
  const captureImage = () => {
    // Use ref for synchronous check to prevent duplicates even in StrictMode
    if (isCapturingRef.current || !webcamRef.current) return;
    
    isCapturingRef.current = true;
    const imageSrc = webcamRef.current.getScreenshot();
    
    if (imageSrc) {
      // Use a more unique ID with random component to prevent collisions
      const uniqueId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      setCaptures((prev) => {
        // Check if this exact image already exists to prevent duplicates
        const imageExists = prev.some(capture => capture.src === imageSrc);
        if (imageExists) {
          return prev;
        }
        return [...prev, { id: uniqueId, src: imageSrc }];
      });
    }
    
    // Reset capturing flag after a short delay
    setTimeout(() => {
      isCapturingRef.current = false;
    }, 300);
  };
  const startTimerCapture = () => {
    if (timerIntervalRef.current) return; // prevent double press

  setCountdown(3);
    setIsCountdownActive(true);

  const interval = setInterval(() => {
    setCountdown((prev) => {
      if (prev <= 1) {
        clearInterval(interval);
          timerIntervalRef.current = null;
          setIsCountdownActive(false);
          // Small delay before capturing to ensure countdown is hidden
          setTimeout(() => {
            captureImage();
          }, 100);
          return 0;
      }
      return prev - 1;
    });
  }, 1000);

    // Store interval ID for cleanup
    timerIntervalRef.current = interval;
  };


  // Draw images to canvas - Vertical photobooth layout
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || captures.length === 0) return;

    const ctx = canvas.getContext("2d");
    
    // Photobooth strip dimensions (vertical layout)
    const imageWidth = 500;
    const imageHeight = 500;
    const gap = 40; // small gap between images (white space)
    const frameBorder = 4; // thin white border around each frame
    const outerBorder = 12; // thicker white border around entire strip
    const horizontalPadding = 120; // horizontal padding (left and right) - increased for more edge space
    const verticalPadding = 50; // vertical padding (top and bottom) - increased for more edge space
    const textHeight = 80;
    const bottomMargin = 80; // extra margin at bottom - increased
    const numImages = 4;
    
    const canvasWidth = imageWidth + (frameBorder * 2) + (outerBorder * 2) + (horizontalPadding * 2) + 200;
    // Calculate content height for vertical centering
    const contentHeight = (numImages * (imageHeight + frameBorder * 2)) + ((numImages - 1) * gap) + bottomMargin;
    const canvasHeight = contentHeight + (outerBorder * 2) + (verticalPadding * 2 + 100);
    
    canvas.width = canvasWidth;
    canvas.height = canvasHeight;

    // Clear canvas with white background
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    // Get last 4 images
    const imagesToUse = captures.slice(-numImages);

    // Load all images first, then draw
    const images = imagesToUse.map(capture => {
      const img = new Image();
      return new Promise((resolve) => {
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = capture.src;
      });
    });

    Promise.all(images).then((loadedImages) => {
      // Canvas background - pure white
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);

      // Draw outer white border (thicker white border around entire strip)
      // Use very light gray for subtle contrast while appearing white
      const borderColor = "#fafafa";
      const borderOffset = outerBorder;
      ctx.fillStyle = borderColor;
      // Create border effect
      ctx.fillRect(0, 0, canvasWidth, borderOffset); // top
      ctx.fillRect(0, 0, borderOffset, canvasHeight); // left
      ctx.fillRect(canvasWidth - borderOffset, 0, borderOffset, canvasHeight); // right
      ctx.fillRect(0, canvasHeight - borderOffset, canvasWidth, borderOffset); // bottom

      // Calculate centered positions (both horizontal and vertical)
      const contentWidth = imageWidth + (frameBorder * 2);
      const frameX = (canvasWidth - contentWidth) / 2;
      
      // Calculate vertical center offset
      const totalContentHeight = (numImages * (imageHeight + frameBorder * 2)) + ((numImages - 1) * gap) + bottomMargin;
      const verticalCenterOffset = (canvasHeight - totalContentHeight - (outerBorder * 2)) / 2;
      const startY = outerBorder + verticalCenterOffset;

      // Draw each image vertically with white borders
      loadedImages.forEach((img, index) => {
        if (!img) return;
        const frameY = startY + index * (imageHeight + frameBorder * 2 + gap);
        const frameWidth = imageWidth + (frameBorder * 2);
        const frameHeight = imageHeight + (frameBorder * 2);

        // Draw white frame border around each image (thin white border)
        // Use very light gray for subtle contrast
        const frameBorderColor = "#fafafa";
        ctx.fillStyle = frameBorderColor;
        // Draw border around the frame
        // Top border
        ctx.fillRect(frameX, frameY, frameWidth, frameBorder);
        // Bottom border
        ctx.fillRect(frameX, frameY + frameHeight - frameBorder, frameWidth, frameBorder);
        // Left border
        ctx.fillRect(frameX, frameY, frameBorder, frameHeight);
        // Right border
        ctx.fillRect(frameX + frameWidth - frameBorder, frameY, frameBorder, frameHeight);
        
        // Fill the inner area with white for the image
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(frameX + frameBorder, frameY + frameBorder, imageWidth, imageHeight);

        // Image position inside the frame
        const imageX = frameX + frameBorder;
        const imageY = frameY + frameBorder;
        
        // Calculate aspect ratio to fit image
        const imgAspect = img.width / img.height;
        const targetAspect = imageWidth / imageHeight;
        
        let drawWidth, drawHeight, drawX, drawY;
        
        if (imgAspect > targetAspect) {
          // Image is wider - fit to height
          drawHeight = imageHeight;
          drawWidth = imageHeight * imgAspect;
          drawX = imageX + (imageWidth - drawWidth) / 2;
          drawY = imageY;
        } else {
          // Image is taller - fit to width
          drawWidth = imageWidth;
          drawHeight = imageWidth / imgAspect;
          drawX = imageX;
          drawY = imageY + (imageHeight - drawHeight) / 2;
        }
        
        ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight);
      });

      // Draw date text at the bottom (centered vertically with content)
      const currentDate = new Date();
      const dateString = currentDate.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      });
      
      const dateY = startY + totalContentHeight - (bottomMargin / 2);
      ctx.fillStyle = "#666666";
      ctx.font = "16px Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(dateString, canvasWidth / 2, dateY);
    });
  }, [captures]);

  // Download canvas as PNG
  const downloadCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas || captures.length === 0) {
      alert("No images to download. Please capture some photos first.");
      return;
    }

    // Ensure canvas is fully rendered before downloading
    const download = () => {
      canvas.toBlob((blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.download = `photobooth-${Date.now()}.png`;
          link.href = url;
          link.click();
          URL.revokeObjectURL(url);
        } else {
          alert("Failed to generate image. Please try again.");
        }
      }, "image/png");
    };

    // Wait a bit for images to load on canvas
    setTimeout(download, 1000);
  };

  // Download individual image as PNG
  const downloadImage = (imageSrc, index) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);
      
      canvas.toBlob((blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.download = `photo-${index + 1}-${Date.now()}.png`;
          link.href = url;
          link.click();
          URL.revokeObjectURL(url);
        }
      }, "image/png");
    };
    img.src = imageSrc;
  };

  // Helper function to start recording with a stream
  const startRecordingWithStream = (stream) => {
    try {
      // Check for supported MIME types - prefer VP9 for 4K quality
      let mimeType = '';
      if (MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')) {
        mimeType = 'video/webm;codecs=vp9,opus'; // Best for 4K
      } else if (MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')) {
        mimeType = 'video/webm;codecs=vp8,opus';
      } else if (MediaRecorder.isTypeSupported('video/webm')) {
        mimeType = 'video/webm';
      } else {
        mimeType = ''; // Let browser choose
      }

      // Create MediaRecorder
      const options = mimeType ? { mimeType } : {};
      const mediaRecorder = new MediaRecorder(stream, options);

      recordedChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { 
          type: mediaRecorder.mimeType || 'video/webm' 
        });
        const videoUrl = URL.createObjectURL(blob);
        setRecordedVideo(videoUrl);
        setIsRecording(false);
      };

      mediaRecorder.onerror = (event) => {
        console.error("MediaRecorder error:", event);
        alert("Recording error occurred");
        setIsRecording(false);
      };

      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start(100); // Collect data every 100ms
      setIsRecording(true);
    } catch (error) {
      console.error("Error creating MediaRecorder:", error);
      alert("Failed to create recorder. Please check browser compatibility.");
    }
  };

  // Start video recording
  const startVideoRecording = async () => {
    if (!webcamRef.current) {
      alert("Webcam not available");
      return;
    }

    try {
      // Get the video stream from webcam
      // react-webcam exposes the video element through the ref
      const videoElement = webcamRef.current.video;
      if (!videoElement) {
        alert("Video element not available");
        return;
      }

      const stream = videoElement.srcObject;
      if (!stream) {
        // Get a new stream with 4K constraints for recording
        const recordingStream = await navigator.mediaDevices.getUserMedia({
          video: recordingConstraints,
          audio: false
        });
        if (recordingStream) {
          startRecordingWithStream(recordingStream);
          return;
        }
        alert("No video stream available");
        return;
      }

      // Try to get a 4K stream for recording
      try {
        const recordingStream = await navigator.mediaDevices.getUserMedia({
          video: recordingConstraints,
          audio: false
        });
        if (recordingStream) {
          startRecordingWithStream(recordingStream);
        } else {
          // Fallback to existing stream
          startRecordingWithStream(stream);
        }
      } catch (error) {
        console.warn("Could not get 4K stream, using existing stream:", error);
        // Fallback to existing stream
        startRecordingWithStream(stream);
      }
    } catch (error) {
      console.error("Error starting recording:", error);
      alert("Failed to start recording. Please check browser compatibility.");
    }
  };

  // Stop video recording
  const stopVideoRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
    }
  };

  // Download recorded video
  const downloadVideo = () => {
    if (!recordedVideo) {
      alert("No video recorded");
      return;
    }

    const link = document.createElement("a");
    link.download = `photobooth-video-${Date.now()}.webm`;
    link.href = recordedVideo;
    link.click();
  };

  // Display constraints (for UI preview)
  const videoConstraints = {
    width: { ideal: 1920, max: 3840 },
    height: { ideal: 1080, max: 2160 },
    facingMode: "user",
  };

  // 4K recording constraints
  const recordingConstraints = {
    width: { ideal: 3840, min: 1920 },
    height: { ideal: 2160, min: 1080 },
    frameRate: { ideal: 60, min: 60 },
    facingMode: "user",

  };

  return (
    <div className="flex flex-row-reverse w-full h-screen bg-black text-white p-6 gap-6 justify-center items-between relative">

      {/* LEFT: Settings Buttons */}
      <div>
        <h2 className="text-xl mb-4 font-semibold">Live Camera</h2>

        <div className="button-container grid gap-2">
          <button 
            onClick={downloadCanvas}
            className="border py-2 px-4 rounded-md hover:bg-white hover:text-black transition-colors"
          >
            Download Canvas (PNG)
          </button>

          <button
            onClick={() =>
              setSettings((prev) => ({ ...prev, mirrored: !prev.mirrored }))
            }
            className="border py-2 px-4 rounded-md"
          >
            Mirrored {settings.mirrored ? "(ON)" : "(OFF)"}
          </button>

          <button onClick={startTimerCapture} className="border py-2 px-4 rounded-md">CountDown</button>
          <button
            onClick={captureImage}
            className="border bg-white text-black py-2 px-4 rounded-md"
          >
            Capture
          </button>
          <button
            onClick={isRecording ? stopVideoRecording : startVideoRecording}
            className={`border py-2 px-4 rounded-md transition-colors ${
              isRecording 
                ? "bg-red-600 text-white hover:bg-red-700" 
                : "hover:bg-white hover:text-black"
            }`}
          >
            {isRecording ? "Stop Recording" : "Record Video"}
          </button>
          {recordedVideo && (
            <button
              onClick={downloadVideo}
              className="border py-2 px-4 rounded-md bg-green-600 text-white hover:bg-green-700 transition-colors"
            >
              Download Video
            </button>
          )}
        </div>
        
      </div>

      {/* Camera */}
      <div className="w-[800px] rounded-xl flex items-center justify-center relative overflow-hidden">
        <WebcamComponent ref={webcamRef} audio={false} mirrored={settings.mirrored} screenshotFormat={settings.screenshotFormat} imageSmoothing={settings.imageSmoothing} videoConstraints={videoConstraints} />
        {/* Countdown Display - Top Right Corner */}
        {isCountdownActive && countdown > 0 && (
          <div className="absolute top-10 right-5 z-50 pointer-events-none">
            <div className="bg-black bg-opacity-80 rounded-full w-24 h-24 flex items-center justify-center border-4 border-white">
              <div className="text-5xl font-bold text-white">
                {countdown}
              </div>
            </div>
          </div>
        )}
        {/* Recording Indicator */}
        {isRecording && (
          <div className="absolute top-10 left-5 z-50 pointer-events-none">
            <div className="bg-red-600 rounded-full w-16 h-16 flex items-center justify-center animate-pulse">
              <div className="w-8 h-8 bg-white rounded-full"></div>
            </div>
            <div className="absolute top-20 left-0 text-white text-sm font-bold bg-black bg-opacity-70 px-2 py-1 rounded">
              REC
            </div>
          </div>
        )}
      </div>

      {/* RIGHT: Captured Images */}
      <div className="w-[200px] rounded-xl p-4 overflow-y-auto custom-scrollbar bg-black">
        <h2 className="text-xl mb-4 font-semibold">Captured Photos</h2>

        <div className="flex  flex-col gap-7">
          {captures.slice(-4).map((capture, index) => (
            <div key={capture.id} className="relative group">
            <img
                src={capture.src}
              alt="capture"
              className="w-full"
            />
              <button
                onClick={() => downloadImage(capture.src, captures.length - 4 + index)}
                className="absolute bottom-2 right-2 bg-black bg-opacity-70 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity"
              >
                Download
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Hidden Canvas for rendering */}
      <canvas
        ref={canvasRef}
        className="hidden"
      />

      {/* Capture Button */}
    
    </div>
  );
}
