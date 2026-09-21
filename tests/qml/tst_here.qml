import QtQuick
import QtTest

// The word "here" sits on the city name, in front of the row's drag handle.
// Same question as the sunrise arrows: a click on the word must not also
// reach the handle behind it, and a word that is only stating the default
// (its tap disabled) must not punch a hole in that handle.
//
//   QT_QPA_PLATFORM=offscreen /usr/lib/qt6/bin/qmltestrunner -input tests/qml
Item {
  id: root
  width: 300
  height: 48

  property int grabPresses: 0
  property int hereTaps: 0
  property bool hereEnabled: true

  function reset() {
    grabPresses = 0
    hereTaps = 0
  }

  MouseArea {
    id: grab
    anchors.fill: parent
    preventStealing: true
    onPressed: root.grabPresses++
  }

  // The name line is a later sibling of the drag handle, and the word's
  // hit target is an Item, not the Text. A TapHandler on a Text lets the
  // press through to the handle; on an Item it stops, which is what the
  // arrow test already measured.
  Column {
    Item {
      id: hereMark
      width: 36
      height: 16

      Text {
        anchors.fill: parent
        text: "here"
      }

      TapHandler {
        enabled: root.hereEnabled
        onTapped: root.hereTaps++
      }
    }
  }

  TestCase {
    name: "HereMarkOverTheRow"
    when: windowShown

    function test_a_click_on_here_does_not_reach_the_grab() {
      root.reset()
      root.hereEnabled = true
      mouseClick(root, hereMark.width / 2, hereMark.height / 2)
      compare(root.hereTaps, 1, "the mark's tap fires")
      compare(root.grabPresses, 0, "and the drag handle sees no press")
    }

    function test_a_click_on_the_row_is_the_grab() {
      root.reset()
      mouseClick(root, 200, 24)
      compare(root.hereTaps, 0, "no tap away from the mark")
      compare(root.grabPresses, 1, "the handle gets the press")
    }

    function test_a_status_mark_lets_the_grab_through() {
      root.reset()
      root.hereEnabled = false
      mouseClick(root, hereMark.width / 2, hereMark.height / 2)
      root.hereEnabled = true
      compare(root.hereTaps, 0, "a mark that is only a status is not a button")
      compare(root.grabPresses, 1, "so the corner is still the drag handle")
    }

    function test_a_hidden_mark_lets_the_grab_through() {
      root.reset()
      hereMark.visible = false
      mouseClick(root, hereMark.width / 2, hereMark.height / 2)
      hereMark.visible = true
      compare(root.hereTaps, 0, "a row on another zone has no mark")
      compare(root.grabPresses, 1, "and its corner still drags")
    }
  }

  // The word the reader sees is a Text. The click has to land on that Text.
  // A handler on a zero-width wrapper around it misses the letters, the press
  // falls through to the row, and nothing about home changes.
  Text {
    id: word
    x: 80
    y: 20
    text: "here"
    property string stored: ""

    MouseArea {
      anchors.fill: parent
      preventStealing: true
      onClicked: word.stored = "Nashville"
    }
  }

  TestCase {
    name: "HereWordTakesTheClick"
    when: windowShown

    function test_clicking_the_letters_stores_the_city() {
      word.stored = ""
      root.reset()
      mouseClick(word, word.width / 2, word.height / 2)
      compare(word.stored, "Nashville", "the click writes the city")
      compare(root.grabPresses, 0, "and the row drag does not take it")
    }
  }
}
