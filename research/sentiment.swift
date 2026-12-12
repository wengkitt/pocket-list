import Foundation
import NaturalLanguage

let texts = try JSONDecoder().decode([String].self, from: FileHandle.standardInput.readDataToEndOfFile())
let tagger = NLTagger(tagSchemes: [.sentimentScore])
let scores: [Double?] = texts.map { text in
    guard !text.isEmpty, NLLanguageRecognizer.dominantLanguage(for: text) == .english else { return nil }
    tagger.string = text
    let tag = tagger.tag(at: text.startIndex, unit: .paragraph, scheme: .sentimentScore).0
    return tag.flatMap { Double($0.rawValue) }
}
FileHandle.standardOutput.write(try JSONEncoder().encode(scores))
