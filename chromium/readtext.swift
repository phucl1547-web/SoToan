// Reads the words in a picture with the text recognition of macOS. The picture (PNG) comes in on stdin; out goes
// {"lines":[{"text","x","y","w","h"}]} in pixels from the top left, or {"error"}. It runs once for each request and ends.
import Foundation
import Vision
import ImageIO
func say(_ o:[String:Any])->Never{FileHandle.standardOutput.write(try! JSONSerialization.data(withJSONObject:o));exit(0)}
let data=FileHandle.standardInput.readDataToEndOfFile()
guard let src=CGImageSourceCreateWithData(data as CFData,nil),let image=CGImageSourceCreateImageAtIndex(src,0,nil) else{say(["error":"Không đọc được ảnh"])}
let request=VNRecognizeTextRequest()
request.recognitionLevel = .accurate
guard let known=try? request.supportedRecognitionLanguages(),known.contains("vi-VT") else{say(["error":"Bản macOS này chưa đọc được tiếng Việt"])}
request.recognitionLanguages=["vi-VT"]
request.usesLanguageCorrection=true
do{try VNImageRequestHandler(cgImage:image).perform([request])}catch{say(["error":"macOS chưa đọc được phần này"])}
let W=Double(image.width),H=Double(image.height)
say(["lines":(request.results ?? []).compactMap{r->[String:Any]? in
  guard let t=r.topCandidates(1).first else{return nil};let b=r.boundingBox
  return ["text":t.string.precomposedStringWithCanonicalMapping,"x":b.minX*W,"y":(1-b.maxY)*H,"w":b.width*W,"h":b.height*H]
}])
