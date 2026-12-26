const { load } = require('cheerio');
const highlight = require('highlight.js');

// Keep source text intact. Only infer a language for unlabelled, recognisable examples.
function detect(source) {
  const text = source.trim();
  if (/^(?:\[[\w.-]+@.+? [^\]]+\][#$] |[$%] \w+ )/m.test(text)) return 'console';
  if (/^#!.*\b(?:ba|z|k)?sh\b/.test(text)) return 'bash';
  if (/^(?:from [\w.]+ import |import [\w.]+(?: as \w+)?$|def \w+\(.*\):$)/m.test(text)) return 'python';
  if (/^package \w+\s*\n/.test(text) && /^(?:import |func )/m.test(text)) return 'go';
  if (/^<\?xml |^<configuration>/.test(text)) return 'xml';
  if (/^<!doctype html|^<html/i.test(text)) return 'html';
  if (/^FROM \S+/m.test(text) && /\n(?:RUN|COPY|ENTRYPOINT|CMD) /.test(text)) return 'dockerfile';
  if (/^apiVersion: /m.test(text) && /^kind: /m.test(text) && !text.includes('{{') &&
      /^(?:#.*\n|---\s*)*(?:apiVersion|kind): /.test(text)) return 'yaml';
  if (/^[{\[]/.test(text) && /":/.test(text)) {
    try { JSON.parse(text); return 'json'; } catch {}
  }
  if (/^(?:SELECT .* FROM |CREATE TABLE |INSERT INTO |SHOW DATABASES;)/i.test(text)) return 'sql';
  if (/^\[[\w.-]+\]\s*\n[\w.-]+\s*=/m.test(text)) return 'ini';
  // Skip mixed transcripts and snippets with prose or prompts.
  const commands = text.split('\n').map(line => line.trim()).filter(line => line && !line.startsWith('#'));
  const command = /^(?:sudo\s+)?(?:apt(?:-get)?|yum|rpm|pip3?|python3?|systemctl|journalctl|docker(?:-compose)?|kubectl|kubeadm|helm|crictl|ctr|nerdctl|k3s|git|svn|cd|ls|cat|mkdir|cp|mv|rm|ln|touch|tar|unzip|curl|wget|go|npm|npx|yarn|make|cmake|gcc|ssh|scp|rsync|chmod|chown|ip|ss|netstat|ps|grep|sed|awk|find|echo|printf|export|source|ceph|rbd|virsh|openstack|hdfs|hadoop|df|du|lsblk|mount|umount|vim?|bash|sh|tail|head|date|which|ansible(?:-playbook)?|adb|qemu-img|jupyter)(?:\s|$)/;
  if (commands.length && commands.every(line => command.test(line)) && !/[<>]{2}|[\u4e00-\u9fff]/.test(commands.join(' '))) return 'bash';
}

const { readFileSync } = require('node:fs');
module.exports = {
  hooks: {
    page(page) {
      if (this.output.name !== 'website') return page;
      const $ = load(page.content, null, false);
      $('pre > code').each((_, code) => {
        const el = $(code);
        if (/\b(?:lang|language)-/.test(el.attr('class') || '')) return;
        const source = el.text();
        const language = detect(source);
        if (!language) return;
        el.addClass('lang-' + language);
        if (language !== 'console') el.html(highlight.highlight(source, { language }).value);
        if (el.text() !== source) throw new Error('代码高亮改变了原文 ' + page.path);
      });
      page.content = $.html();

      return page;
    },
    finish() {
      if (this.output.name !== 'website') return;
      // HonKit assigns heading IDs after the page hook. Index the published
      // HTML in sidebar order, including pages reused by incremental builds.
      const read = file => load(readFileSync(this.output.resolve(file), 'utf8'));
      const home = read('index.html');
      const index = Object.create(null);
      for (const link of home('li.chapter[data-path] > a')) {
        const url = home(link).attr('href');
        const $ = url === './' ? home : read(url);
        const title = home(link).text().trim();
        const sections = [];
        for (const node of $('.markdown-section').children()) {
          const el = $(node);
          const text = el.text().replace(/\s+/g, ' ').trim();
          if (/^h[1-6]$/.test(node.name) && el.attr('id')) {
            sections.push({ id: el.attr('id'), heading: text, body: '' });
          } else if (text) {
            if (!sections.length) sections.push({ id: '', heading: '', body: '' });
            const section = sections.at(-1);
            section.body += (section.body ? ' ' : '') + text;
          }
        }
        index[url] = { title, sections };
      }
      return this.output.writeFile('search_plus_index.json', JSON.stringify(index));
    }
  }
};
