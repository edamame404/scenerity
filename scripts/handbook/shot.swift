// Opens one original for make_shots.py with what macOS has: `shot <original> <new.tiff> [temperature=K] [tint=T] [exposure=stops]`.
// A raw file is developed by Core Image (CIRAWFilter), any other picture is opened as it is. The picture is turned upright,
// converted to sRGB and written to <new.tiff>. The printed JSON holds the recorded settings and how many people Vision sees.
import CoreImage
import Foundation
import ImageIO
import UniformTypeIdentifiers
import Vision

func stop(_ why: String) -> Never { FileHandle.standardError.write(Data((why + "\n").utf8)); exit(1) }
let args = CommandLine.arguments
guard args.count > 2 else { stop("usage: shot <original> <new.tiff> [temperature=K] [tint=T] [exposure=stops]") }
let from = URL(fileURLWithPath: args[1]), to = URL(fileURLWithPath: args[2])
var want: [String: Float] = [:]
for a in args.dropFirst(3) {
	let p = a.split(separator: "=").map(String.init)
	guard p.count == 2, let v = Float(p[1]) else { stop("cannot read \(a)") }
	want[p[0]] = v
}
guard let source = CGImageSourceCreateWithURL(from as CFURL, nil), let type = CGImageSourceGetType(source).flatMap({ UTType($0 as String) }),
	let props = CGImageSourceCopyPropertiesAtIndex(source, 0, nil) as? [CFString: Any] else { stop("macOS cannot read this file") }
let exif = props[kCGImagePropertyExifDictionary] as? [CFString: Any] ?? [:], tiff = props[kCGImagePropertyTIFFDictionary] as? [CFString: Any] ?? [:]
var out: [String: Any] = ["raw": type.conforms(to: .rawImage)]

let picture: CIImage
if type.conforms(to: .rawImage) {
	guard let raw = CIRAWFilter(imageURL: from) else { stop("Core Image cannot develop this raw file") }
	// both values are always set, so that two versions of a shot differ only in the one that was asked for
	let own = (raw.neutralTemperature, raw.neutralTint)
	out["cameraTemperature"] = own.0; out["cameraTint"] = own.1
	raw.neutralTemperature = want["temperature"] ?? own.0
	raw.neutralTint = want["tint"] ?? own.1
	raw.exposure = want["exposure"] ?? 0
	out["temperature"] = raw.neutralTemperature; out["tint"] = raw.neutralTint; out["exposure"] = raw.exposure
	guard let p = raw.outputImage else { stop("Core Image gave no picture") }
	picture = p   // already upright
} else {
	guard let p = CIImage(contentsOf: from, options: [.applyOrientationProperty: true]) else { stop("this picture cannot be opened") }
	picture = p
}
let sRGB = CGColorSpace(name: CGColorSpace.sRGB)!
guard let image = CIContext().createCGImage(picture, from: picture.extent.integral, format: .RGBA8, colorSpace: sRGB),
	let file = CGImageDestinationCreateWithURL(to as CFURL, UTType.tiff.identifier as CFString, 1, nil) else { stop("the picture cannot be drawn") }
CGImageDestinationAddImage(file, image, nil)
guard CGImageDestinationFinalize(file) else { stop("the picture cannot be written") }

// the whole picture and its overlapping parts, because small faces are missed in a large picture
let w = image.width, h = image.height
var parts = [CGRect(x: 0, y: 0, width: w, height: h)]
for i in 0..<3 { for j in 0..<3 { parts.append(CGRect(x: i * w / 4, y: j * h / 4, width: w / 2, height: h / 2)) } }
var faces = 0, bodies = 0
for part in parts {
	guard let cut = image.cropping(to: part) else { stop("the picture cannot be searched for people") }
	let face = VNDetectFaceRectanglesRequest(), body = VNDetectHumanRectanglesRequest()
	body.upperBodyOnly = false
	do { try VNImageRequestHandler(cgImage: cut).perform([face, body]) } catch { stop("the search for people failed: \(error.localizedDescription)") }
	faces = max(faces, face.results?.count ?? 0); bodies = max(bodies, body.results?.count ?? 0)
}
out["faces"] = faces; out["bodies"] = bodies

func number(_ k: CFString) -> Double? { (exif[k] as? NSNumber)?.doubleValue }
out["model"] = tiff[kCGImagePropertyTIFFModel] as? String
out["software"] = tiff[kCGImagePropertyTIFFSoftware] as? String
out["exported"] = !type.conforms(to: .rawImage) && number(kCGImagePropertyExifColorSpace) != 1   // the camera writes 1, a photo program that saved the file anew did not
out["aperture"] = number(kCGImagePropertyExifFNumber); out["shutter"] = number(kCGImagePropertyExifExposureTime)
out["iso"] = (exif[kCGImagePropertyExifISOSpeedRatings] as? [NSNumber])?.first?.intValue
out["focal"] = number(kCGImagePropertyExifFocalLength); out["focal35"] = number(kCGImagePropertyExifFocalLenIn35mmFilm)
out["ev"] = number(kCGImagePropertyExifExposureBiasValue)
print(String(data: try! JSONSerialization.data(withJSONObject: out, options: [.sortedKeys]), encoding: .utf8)!)
