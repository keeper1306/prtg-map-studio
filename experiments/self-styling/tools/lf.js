/* Reads a text file as the repository stores it: with LF line endings. A checkout on Windows (git's core.autocrlf=true) or an
   editor can turn every LF into CRLF; the build then no longer finds the lines it looks for (markup.html: "no script place") or
   makes objects with other bytes and so other file names. Only a file whose every line ends in CRLF is turned back: a file with
   mixed endings is read as it is, since git leaves such a file alone and types/status/extra.js carries one CR that is part of
   the status object users have. */
const fs=require('fs');
function readText(f){
  const t=fs.readFileSync(f,'utf8');
  return t.indexOf('\r\n')>=0&&!/(^|[^\r])\n/.test(t)?t.replace(/\r\n/g,'\n'):t;
}
module.exports={readText};
