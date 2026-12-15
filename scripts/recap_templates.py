"""Modèles PDF à remplir (formulaires) pour le Récap perso du Journal Flying.
Usage : python3 scripts/recap_templates.py  →  models/recap-quotidien.pdf, recap-hebdo.pdf, recap-mensuel.pdf
"""
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor, white
import os

W, H = A4
M = 36  # marge
INK = HexColor('#101418'); Y = HexColor('#ffd84a'); MUTE = HexColor('#64748b'); LINE = HexColor('#cbd5e1'); FILL = HexColor('#f8fafc')
THEMES = {'Récap quotidien': ('#0284c7', '#e0f2fe', '#0c4a6e', 'QUOTIDIEN'), 'Récap hebdo': ('#7c3aed', '#ede9fe', '#3b0764', 'HEBDO'), 'Récap mensuel': ('#059669', '#d1fae5', '#064e3b', 'MENSUEL')}
ZONE = {'fx': HexColor('#2563eb'), 'stk': HexColor('#16a34a'), 'cry': HexColor('#ea580c'), 'eco': HexColor('#9333ea'), 'trd': HexColor('#101418')}


class Doc:
    def __init__(self, path, kind, title, soft=False):
        self.soft = soft  # fond coloré + cases arrondies
        self.c = canvas.Canvas(path, pagesize=A4)
        self.c.setTitle(title); self.c.setAuthor('Flying'); self.c.setSubject(kind)
        self.kind, self.title, self.page, self.n = kind, title, 0, 0
        self.y = H
        a, l, d, tag = THEMES[kind]
        self.A, self.L, self.D, self.tag = HexColor(a), HexColor(l), HexColor(d), tag

    def fid(self, base):
        self.n += 1
        return f'p{self.page}_{base}_{self.n}'

    def new(self, title, sub='', zone='trd'):
        if self.page:
            self.c.showPage()
        self.page += 1
        c = self.c
        if self.soft:
            c.setFillColor(self.L); c.rect(0, 0, W, H, stroke=0, fill=1)
        # bandeau en dégradé (couleur de la temporalité)
        steps = 40
        for i in range(steps):
            t = i / (steps - 1)
            r = self.D.red + (self.A.red - self.D.red) * t; g = self.D.green + (self.A.green - self.D.green) * t; b = self.D.blue + (self.A.blue - self.D.blue) * t
            c.setFillColorRGB(r, g, b); c.rect(W * i / steps, H - 70, W / steps + 1, 70, stroke=0, fill=1)
        # formes décoratives
        c.setFillColor(white); c.setFillAlpha(0.08); c.circle(W - 60, H - 10, 70, stroke=0, fill=1); c.circle(W - 150, H - 80, 40, stroke=0, fill=1); c.setFillAlpha(1)
        c.setFillColor(Y); p = c.beginPath(); p.moveTo(M, H - 44); p.lineTo(M + 20, H - 35); p.lineTo(M, H - 26); p.lineTo(M + 5, H - 35); p.close(); c.drawPath(p, stroke=0, fill=1)
        c.setFillColor(white); c.setFont('Helvetica-Bold', 18); c.drawString(M + 30, H - 38, title)
        c.setFont('Helvetica', 9); c.setFillColor(HexColor('#e2e8f0')); c.drawString(M + 30, H - 53, sub or self.title)
        # étiquette de temporalité
        tw = c.stringWidth(self.tag, 'Helvetica-Bold', 8) + 16
        c.setFillColor(Y); c.roundRect(W - M - tw, H - 41, tw, 15, 7, stroke=0, fill=1)
        c.setFillColor(INK); c.setFont('Helvetica-Bold', 8); c.drawCentredString(W - M - tw / 2, H - 36.5, self.tag)
        # pastille de zone (Forex, actions, crypto, économie)
        if zone != 'trd':
            zl = {'fx': 'FOREX', 'stk': 'ACTIONS', 'cry': 'CRYPTO', 'eco': 'ÉCONOMIE'}[zone]
            zw = c.stringWidth(zl, 'Helvetica-Bold', 7) + 14
            c.setFillColor(ZONE[zone]); c.roundRect(W - M - zw, H - 60, zw, 13, 6, stroke=0, fill=1)
            c.setFillColor(white); c.setFont('Helvetica-Bold', 7); c.drawCentredString(W - M - zw / 2, H - 56, zl)
        # pied de page
        c.setFillColor(self.A); c.rect(0, 0, W, 4, stroke=0, fill=1)
        c.setFillColor(self.A); c.circle(W - M - 8, 20, 9, stroke=0, fill=1)
        c.setFillColor(white); c.setFont('Helvetica-Bold', 8); c.drawCentredString(W - M - 8, 17.5, str(self.page))
        c.setFillColor(MUTE); c.setFont('Helvetica', 7); c.drawString(M, 17, 'Flying · Récap perso · remplis les champs puis importe ce PDF dans le Journal')
        self.y = H - 90

    def h(self, txt, zone='trd'):
        c = self.c
        if self.y < 90:
            return
        if self.y < H - 100:
            self.y -= 8
        col = ZONE[zone] if zone != 'trd' else self.A
        tw = c.stringWidth(txt, 'Helvetica-Bold', 10.5)
        c.setFillColor(self.L); c.roundRect(M, self.y - 4, tw + 22, 17, 8, stroke=0, fill=1)
        c.setFillColor(col); c.circle(M + 8, self.y + 4.5, 3.2, stroke=0, fill=1)
        c.setFillColor(self.D); c.setFont('Helvetica-Bold', 10.5); c.drawString(M + 16, self.y, txt)
        self.y -= 20

    def band(self, txt, col=None):
        # gros titre de partie, barre pleine largeur
        c = self.c; col = col or self.A
        self.y -= 18
        c.setFillColor(col); c.roundRect(M, self.y - 8, W - 2 * M, 26, 8, stroke=0, fill=1)
        c.setFillColor(Y); c.roundRect(M + 10, self.y - 1, 4, 12, 2, stroke=0, fill=1)
        c.setFillColor(white); c.setFont('Helvetica-Bold', 15); c.drawString(M + 22, self.y - 1, txt)
        self.y -= 26

    def hint(self, txt):
        self.c.setFillColor(MUTE); self.c.setFont('Helvetica-Oblique', 8); self.c.drawString(M, self.y, txt); self.y -= 12

    def field(self, label, h=40, x=M, w=None, multi=True, advance=True, name='f'):
        c = self.c; w = w or (W - 2 * M)
        if label:
            c.setFillColor(self.A); c.setFont('Helvetica-Bold', 7.5); c.drawString(x, self.y, label.upper())
        top = self.y - 3
        if self.soft:
            c.setFillColor(white); c.setStrokeColor(self.A); c.setStrokeAlpha(0.35); c.setLineWidth(0.8)
            c.roundRect(x, top - h, w, h, min(8, h / 2.5), stroke=1, fill=1); c.setStrokeAlpha(1)
            c.acroForm.textfield(name=self.fid(name), x=x + 4, y=top - h + 1, width=w - 8, height=h - 2, borderWidth=0, fillColor=None, borderColor=None, textColor=INK,
                                 fontName='Helvetica', fontSize=9 if multi else 10, fieldFlags='multiline' if multi else '', tooltip=label or '')
            if advance:
                self.y = top - h - 11
            return top - h
        c.setFillColor(self.A); c.rect(x, top - h, 2.5, h, stroke=0, fill=1)
        c.acroForm.textfield(name=self.fid(name), x=x + 2.5, y=top - h, width=w - 2.5, height=h, borderColor=self.L, fillColor=FILL, textColor=INK,
                             fontName='Helvetica', fontSize=9 if multi else 10, borderWidth=0.8, fieldFlags='multiline' if multi else '', forceBorder=True, tooltip=label or '')
        if advance:
            self.y = top - h - 12
        return top - h

    def row(self, labels, h=22, multi=False, ratios=None):
        ratios = ratios or [1] * len(labels)
        tot = sum(ratios); gap = 8; x = M; avail = W - 2 * M - gap * (len(labels) - 1); bottom = self.y
        for lab, r in zip(labels, ratios):
            w = avail * r / tot
            bottom = self.field(lab, h=h, x=x, w=w, multi=multi, advance=False)
            x += w + gap
        self.y = bottom - 12

    def table(self, cols, rows, ratios=None, rh=17, labels=None):
        c = self.c; ratios = ratios or [1] * len(cols); tot = sum(ratios); w0 = W - 2 * M
        xs = [M]; [xs.append(xs[-1] + w0 * r / tot) for r in ratios]
        c.setFillColor(self.A); c.roundRect(M, self.y - 4, w0, 15, 4, stroke=0, fill=1)
        c.setFillColor(white); c.setFont('Helvetica-Bold', 7.5)
        for i, t in enumerate(cols):
            c.drawString(xs[i] + 3, self.y, t)
        self.y -= 4
        if self.soft:
            c.setFillColor(white); c.setStrokeColor(self.A); c.setStrokeAlpha(0.35); c.setLineWidth(0.8)
            c.roundRect(M, self.y - rows * rh - 3, w0, rows * rh + 3, 6, stroke=1, fill=1); c.setStrokeAlpha(1)
        for r in range(rows):
            top = self.y
            for i in range(len(cols)):
                if labels and i == 0 and r < len(labels):
                    c.setFillColor(self.L); c.rect(xs[0], top - rh, xs[1] - xs[0], rh, stroke=0, fill=1)
                    c.setFillColor(self.D); c.setFont('Helvetica-Bold', 8); c.drawString(xs[0] + 4, top - rh + 5, labels[r])
                    continue
                if self.soft:
                    if i: c.setStrokeColor(LINE); c.setLineWidth(0.4); c.line(xs[i], top - rh + 2, xs[i], top - 1)
                    if r < rows - 1: c.setStrokeColor(LINE); c.setLineWidth(0.4); c.line(xs[i] + 2, top - rh, xs[i + 1] - 2, top - rh)
                    c.acroForm.textfield(name=self.fid('t'), x=xs[i] + 2, y=top - rh + 1, width=xs[i + 1] - xs[i] - 4, height=rh - 2, borderWidth=0, fillColor=None, borderColor=None,
                                         textColor=INK, fontName='Helvetica', fontSize=8)
                    continue
                c.acroForm.textfield(name=self.fid('t'), x=xs[i], y=top - rh, width=xs[i + 1] - xs[i], height=rh, borderColor=LINE, fillColor=white if r % 2 == 0 else FILL,
                                     textColor=INK, fontName='Helvetica', fontSize=8, borderWidth=0.5, forceBorder=True)
            self.y -= rh
        self.y -= 12

    def checks(self, items, cols=2):
        c = self.c; w0 = (W - 2 * M) / cols
        for i, t in enumerate(items):
            x = M + (i % cols) * w0
            c.acroForm.checkbox(name=self.fid('c'), x=x, y=self.y - 3, size=11, buttonStyle='check', borderColor=self.A, fillColor=white, textColor=self.A, forceBorder=True)
            c.setFillColor(INK); c.setFont('Helvetica', 8.5); c.drawString(x + 16, self.y, t)
            if i % cols == cols - 1 or i == len(items) - 1:
                self.y -= 16
        self.y -= 4

    def scale(self, label, n=5, lo='', hi=''):
        c = self.c
        c.setFillColor(self.A); c.setFont('Helvetica-Bold', 7.5); c.drawString(M, self.y, label.upper())
        x = M + 170
        c.setFont('Helvetica', 7.5); c.drawRightString(x - 6, self.y, lo)
        g = self.fid('s')
        for i in range(1, n + 1):
            c.acroForm.radio(name=g, value=str(i), x=x + (i - 1) * 26, y=self.y - 3, size=11, buttonStyle='circle', borderColor=self.A, fillColor=white, textColor=self.A, forceBorder=True)
            c.setFillColor(INK); c.drawString(x + (i - 1) * 26 + 13, self.y, str(i))
        c.setFillColor(MUTE); c.drawString(x + n * 26 + 4, self.y, hi)
        self.y -= 18

    def rest(self, label, minh=40):
        h = max(minh, self.y - 40)
        self.field(label, h=h)

    def save(self):
        self.c.save()


CUR = ['EUR', 'USD', 'GBP', 'CHF', 'AUD', 'CAD', 'NZD']
IDX = ['S&P 500', 'Nasdaq 100', 'Dow Jones', 'CAC 40', 'DAX', 'Nikkei 225']


def cover(d, period_label, extra=()):
    d.row([period_label, 'Rédigé le', 'Heure'], h=22, ratios=[2, 1, 1])
    d.scale('Énergie / concentration', 5, 'faible', 'au top')
    d.scale('Confiance dans mon analyse', 5, 'faible', 'forte')
    d.h('À retenir (3 points maximum)')
    for i in range(3):
        d.field(f'Point {i + 1}', h=34)
    d.h('Biais général')
    d.row(['Appétit pour le risque (risk-on / risk-off)', 'Dollar', 'Actions', 'Crypto'], h=22, ratios=[2, 1, 1, 1])
    for e in extra:
        d.field(e, h=50)


def daily(path):
    d = Doc(path, 'Récap quotidien', 'Récap quotidien · Forex, actions, crypto et économie', soft=True)
    half = (W - 2 * M - 12) / 2; x2 = M + half + 12

    # Page 1 : vue d'ensemble
    d.new('Récap du jour', 'Vue d\'ensemble avant la séance')
    # emplacement pour un titre dans le bandeau
    c = d.c; tx, tw2 = M + 195, W - 2 * M - 195 - 90
    c.setFillColor(white); c.setFillAlpha(0.14); c.setStrokeColor(white); c.setStrokeAlpha(0.45); c.setLineWidth(0.8)
    c.roundRect(tx, H - 52, tw2, 28, 9, stroke=1, fill=1); c.setFillAlpha(1); c.setStrokeAlpha(1)
    c.setFillColor(HexColor('#bae6fd')); c.setFont('Helvetica-Bold', 6.5); c.drawString(tx + 8, H - 20, 'TITRE DU JOUR')
    c.acroForm.textfield(name=d.fid('titre'), x=tx + 6, y=H - 51, width=tw2 - 12, height=26, borderWidth=0, fillColor=None, borderColor=None,
                         textColor=white, fontName='Helvetica-Bold', fontSize=13, tooltip='Titre du jour')
    d.field('Date et heure', h=20, w=half, multi=False)
    d.scale('Énergie / concentration', 5, 'faible', 'au top')
    d.scale('Confiance dans mon analyse', 5, 'faible', 'forte')
    y0 = d.y
    d.h('À retenir (3 points)')
    yl = d.y
    for i in range(3):
        d.y = d.field(f'Point {i + 1}', h=20, w=half, multi=False, advance=False) - 10
    yl_end = d.y
    d.y = y0
    # titre « Biais général » dans la colonne de droite
    c = d.c; tw = c.stringWidth('Biais général', 'Helvetica-Bold', 10.5)
    d.y -= 8
    c.setFillColor(d.L); c.roundRect(x2, d.y - 4, tw + 22, 17, 8, stroke=0, fill=1)
    c.setFillColor(d.A); c.circle(x2 + 8, d.y + 4.5, 3.2, stroke=0, fill=1)
    c.setFillColor(d.D); c.setFont('Helvetica-Bold', 10.5); c.drawString(x2 + 16, d.y, 'Biais général')
    d.y = yl
    q = (half - 8) / 2
    d.field('Risk-on / risk-off', h=20, x=x2, w=q, multi=False, advance=False); d.y = d.field('Dollar', h=20, x=x2 + q + 8, w=q, multi=False, advance=False) - 10
    d.field('Actions', h=20, x=x2, w=q, multi=False, advance=False); d.y = d.field('Crypto', h=20, x=x2 + q + 8, w=q, multi=False, advance=False) - 10
    d.field('En une phrase', h=20, x=x2, w=half, multi=False, advance=False)
    d.y = yl_end
    d.h('Contexte', 'eco')
    d.row(['Ce qui a bougé hier et cette nuit', 'Géopolitique, matières premières'], h=40, multi=True)
    d.row(['Ce que l\'économie me dit (synthèse)', 'Humeur, ce qui peut me perturber'], h=40, multi=True)
    d.band('Forex', ZONE['fx'])
    d.h('Les 7 devises', 'fx')
    d.table(['Devise', 'Biais', 'Force (1-5)', 'Pourquoi (données, BC, flux)'], 7, [1, 1.2, 1, 6], rh=16, labels=CUR)
    d.h('Paires à surveiller', 'fx')
    d.table(['Paire', 'Tendance D1 / H4', 'Niveaux clés', 'Scénario haussier', 'Scénario baissier'], 4, [1.2, 1.6, 2, 2.6, 2.6], rh=16)
    d.field('Positionnement (COT, Retail) et sentiment', h=36)

    # Page 2 : actions, crypto, plan et bilan
    d.new('Actions, crypto, plan et bilan', 'Les autres marchés, ce que je cherche, ce que j\'en retiens')
    d.band('Actions', ZONE['stk'])
    d.row(['Indices (S&P, Nasdaq, CAC, DAX…)', 'Secteurs et valeurs à surveiller', 'Mon biais actions'], h=50, multi=True)
    d.band('Crypto', ZONE['cry'])
    d.row(['Bitcoin, Ether : niveaux, tendance', 'Sentiment (peur / avidité, flux ETF)', 'Mon biais crypto'], h=50, multi=True)
    d.band('Plan de trading')
    d.table(['Paire / actif', 'Sens', 'Entrée', 'Stop', 'Objectif', 'Rmax', 'Pourquoi'], 6, [1.4, .8, 1, 1, 1, .7, 4], rh=16)
    d.checks(['Pas de news forte dans les 30 min', 'Le trade est dans mon plan de trade', 'Stop placé avant d\'entrer', 'Risque pas plus grand que le Rmax', 'Biais D1 cohérent', 'Je suis calme (pas de FOMO)'])
    d.row(['Perte max du jour (R)', 'Trades max', 'J\'arrête si…'], h=20, ratios=[1, 1, 3])
    d.band('Bilan du jour')
    d.row(['Résultat (R)', 'Résultat (€/$)', 'Note /10'], h=20)
    d.checks(['J\'ai suivi mon plan', 'J\'ai respecté mes stops', 'Pas de trade impulsif', 'J\'ai rempli mon journal'], cols=4)
    d.row(['Ce que j\'ai bien fait', 'Ce que je dois améliorer', 'Pour demain'], h=60, multi=True)
    d.save()


def weekly(path):
    d = Doc(path, 'Récap hebdo', 'Récap hebdomadaire · Forex, actions, crypto et économie')
    d.new('Récap de la semaine', 'Vue d\'ensemble')
    cover(d, 'Semaine (n° et dates)', ['Le fait marquant de la semaine', 'Ce que le marché a « pricé » cette semaine'])
    d.rest('Résumé en quelques lignes')

    d.new('Économie : la semaine écoulée', 'Chiffres publiés et surprises', 'eco')
    d.h('Principales publications', 'eco')
    d.table(['Jour', 'Devise', 'Indicateur', 'Prévision', 'Publié', 'Surprise', 'Réaction du marché'], 12, [.8, .9, 3.2, 1.1, 1.1, 1, 3])
    d.rest('Lecture d\'ensemble : croissance, inflation, emploi')

    d.new('Banques centrales', 'Décisions, discours, attentes de taux', 'eco')
    d.table(['Banque', 'Taux actuel', 'Ton (faucon / colombe)', 'Prochaine réunion', 'Ce qui a changé cette semaine'], 7, [1.2, 1, 1.6, 1.4, 4.5],
            labels=['Fed', 'BCE', 'BoE', 'BNS', 'RBA', 'BdC', 'RBNZ'])
    d.field('Discours et phrases importantes', h=90)
    d.rest('Attentes de taux du marché (baisses / hausses prévues)')

    d.new('Forex : force des devises', 'Classement et positionnement', 'fx')
    d.table(['Devise', 'Perf. semaine', 'Rang', 'Biais semaine prochaine', 'Pourquoi'], 7, [1, 1.2, .8, 1.8, 5], labels=CUR)
    d.h('Positionnement (COT, Retail)', 'fx')
    d.table(['Devise', 'Institutionnels', 'Fonds spéculatifs', 'Retail', 'Lecture'], 7, [1, 1.3, 1.3, 1.1, 4.3], labels=CUR)
    d.rest('Synthèse Forex')

    for k in (1, 2):
        d.new(f'Forex : paires en focus ({k}/2)', 'Analyse détaillée', 'fx')
        for i in range(3):
            d.row(['Paire', 'Tendance W1 / D1', 'Variation semaine'], h=20, ratios=[1, 2, 1])
            d.row(['Niveaux clés (supports / résistances)', 'Scénario pour la semaine prochaine'], h=60, multi=True, ratios=[1, 1.4])

    d.new('Actions', 'Indices, secteurs, résultats d\'entreprises', 'stk')
    d.table(['Indice', 'Clôture', 'Variation semaine', 'Commentaire'], 6, [1.4, 1, 1.2, 5], labels=IDX)
    d.field('Secteurs gagnants / perdants', h=70)
    d.field('Résultats d\'entreprises et valeurs marquantes', h=70)
    d.rest('Biais actions pour la semaine prochaine')

    d.new('Crypto', 'Bitcoin, Ether, sentiment', 'cry')
    d.table(['Actif', 'Prix', 'Variation semaine', 'Niveaux clés', 'Commentaire'], 4, [1.2, 1, 1.2, 2, 4], labels=['Bitcoin', 'Ether', 'TOTAL3', 'Autre'])
    d.field('Flux (ETF, volumes), régulation, actualité', h=90)
    d.rest('Biais crypto pour la semaine prochaine')

    d.new('Géopolitique et matières premières', 'Ce qui peut faire bouger les marchés', 'eco')
    d.table(['Thème', 'Ce qui s\'est passé', 'Impact probable'], 6, [1.5, 4, 3])
    d.table(['Matière première', 'Prix', 'Variation', 'Commentaire'], 4, [1.4, 1, 1, 5], labels=['Pétrole (WTI)', 'Or', 'Gaz', 'Cuivre'])
    d.rest('Risques à surveiller')

    d.new('Bilan trading de la semaine', 'Chiffres et discipline')
    d.row(['Nombre de trades', 'Gagnants', 'Perdants', 'Résultat (R)', 'Résultat (€/$)'], h=22)
    d.row(['Meilleur trade', 'Pire trade', 'Drawdown max (R)'], h=22)
    d.table(['Setup', 'Trades', 'Taux de réussite', 'Résultat (R)', 'Commentaire'], 5, [2, .8, 1.2, 1, 4])
    d.checks(['Plan respecté sur tous les trades', 'Aucune journée au-delà de la perte max', 'Journal tenu chaque jour', 'Récaps quotidiens faits'])
    d.field('Erreurs répétées', h=55)
    d.rest('Ce qui a bien marché')

    d.new('La semaine prochaine', 'Calendrier et rendez-vous', 'eco')
    d.table(['Jour', 'Heure', 'Devise', 'Événement', 'Prévision', 'Ce que j\'attends'], 14, [.8, .8, .8, 3.5, 1.1, 3.2])
    d.rest('Rendez-vous hors calendrier (sommets, élections, OPEP+)')

    d.new('Plan et objectifs', 'Pour la semaine prochaine')
    d.field('Mes 3 objectifs de la semaine', h=80)
    d.field('Paires et actifs que je surveille, et pourquoi', h=80)
    d.field('Règles sur lesquelles je me concentre', h=70)
    d.rest('Notes libres')
    d.save()


def monthly(path):
    d = Doc(path, 'Récap mensuel', 'Récap mensuel · Forex, actions, crypto et économie')
    d.new('Récap du mois', 'Vue d\'ensemble')
    cover(d, 'Mois', ['Les 3 grands thèmes du mois'])
    d.rest('Résumé du mois')

    d.new('Synthèse des marchés', 'Performances du mois')
    d.table(['Marché', 'Début', 'Fin', 'Variation', 'Commentaire'], 12, [1.6, 1, 1, 1, 4.5],
            labels=['EUR/USD', 'GBP/USD', 'USD/CHF', 'AUD/USD', 'USD/CAD', 'NZD/USD', 'S&P 500', 'CAC 40', 'Bitcoin', 'Or', 'Pétrole', 'US 10 ans'])
    d.rest('Ce qui ressort')

    zones = [('États-Unis (USD)', 'eco'), ('Zone euro (EUR)', 'eco'), ('Royaume-Uni et Suisse (GBP, CHF)', 'eco'), ('Australie, Canada, N.-Zélande', 'eco'), ('Chine, Japon et reste du monde', 'eco')]
    for z, zo in zones:
        d.new('Économie : ' + z, 'Croissance, inflation, emploi', zo)
        d.table(['Indicateur', 'Dernier', 'Précédent', 'Tendance', 'Commentaire'], 7, [2, 1, 1, 1, 4],
                labels=['Inflation (CPI)', 'Inflation sous-jacente', 'Chômage', 'Emploi', 'PIB', 'Ventes au détail', 'PMI / confiance'])
        d.field('Lecture : où en est le cycle ?', h=80)
        d.rest('Impact sur la devise et la banque centrale')

    d.new('Banques centrales', 'Décisions du mois et attentes', 'eco')
    d.table(['Banque', 'Taux début', 'Taux fin', 'Décision', 'Ton', 'Attentes du marché'], 7, [1.1, 1, 1, 1.4, 1.3, 3.5], labels=['Fed', 'BCE', 'BoE', 'BNS', 'RBA', 'BdC', 'RBNZ'])
    d.rest('Divergences de politique monétaire et paires concernées')

    d.new('Taux et obligations', 'Courbes, écarts de taux', 'eco')
    d.table(['Taux', 'Début', 'Fin', 'Variation', 'Commentaire'], 6, [1.6, 1, 1, 1, 4.5], labels=['US 2 ans', 'US 10 ans', 'Bund 10 ans', 'Gilt 10 ans', 'JGB 10 ans', 'OAT 10 ans'])
    d.rest('Écarts de taux et effet sur le Forex')

    d.new('Forex : bilan des devises', 'Force relative sur le mois', 'fx')
    d.table(['Devise', 'Perf. mois', 'Rang', 'Thème dominant', 'Biais mois prochain'], 7, [1, 1.2, .8, 4, 2], labels=CUR)
    d.rest('Synthèse')
    d.new('Forex : paires et positionnement', 'COT, Retail, paires en tendance', 'fx')
    d.table(['Paire', 'Tendance', 'Niveaux clés', 'Scénario mois prochain'], 8, [1.2, 1.4, 2.4, 4])
    d.rest('Positionnement COT et Retail : ce qui a changé')

    d.new('Actions : indices et secteurs', 'US, Europe, Asie', 'stk')
    d.table(['Indice', 'Variation mois', 'Plus haut', 'Plus bas', 'Commentaire'], 6, [1.4, 1, 1, 1, 4.5], labels=IDX)
    d.rest('Rotation sectorielle')
    d.new('Actions : thèmes et résultats', 'Ce qui a porté ou pesé', 'stk')
    d.field('Résultats d\'entreprises marquants', h=150)
    d.rest('Biais actions pour le mois prochain')

    d.new('Crypto', 'Bitcoin, Ether, altcoins, flux', 'cry')
    d.table(['Actif', 'Début', 'Fin', 'Variation', 'Commentaire'], 4, [1.2, 1, 1, 1, 5], labels=['Bitcoin', 'Ether', 'TOTAL3', 'Autre'])
    d.field('Flux, régulation, adoption', h=110)
    d.rest('Biais crypto pour le mois prochain')

    d.new('Matières premières et géopolitique', 'Pétrole, or, conflits, élections', 'eco')
    d.table(['Thème', 'Ce qui s\'est passé', 'Impact sur les marchés'], 7, [1.6, 4, 3])
    d.rest('Risques pour le mois prochain')

    d.new('Performance de trading (1/2)', 'Chiffres du mois')
    d.row(['Trades', 'Gagnants', 'Taux de réussite', 'Résultat (R)', 'Résultat (€/$)'], h=22)
    d.row(['R moyen gagnant', 'R moyen perdant', 'Espérance par trade (R)', 'Drawdown max (R)'], h=22)
    d.table(['Setup', 'Trades', 'Réussite', 'Résultat (R)', 'Je garde / j\'ajuste / j\'arrête'], 6, [2, .8, 1, 1, 3.5])
    d.table(['Paire / actif', 'Trades', 'Résultat (R)', 'Commentaire'], 6, [1.6, .8, 1, 5])
    d.rest('Lecture des chiffres')
    d.new('Performance de trading (2/2)', 'Discipline et process')
    d.checks(['Plan respecté sur tous les trades', 'Aucune journée au-delà de la perte max', 'Journal tenu chaque jour', 'Récaps quotidiens et hebdo faits', 'Risque par trade respecté (Rmax)', 'Pas de trade hors plan'])
    d.field('Mes 3 meilleurs trades et pourquoi', h=90)
    d.field('Mes 3 pires trades et pourquoi', h=90)
    d.rest('Erreurs à ne plus refaire')

    d.new('Psychologie', 'État d\'esprit et habitudes')
    d.scale('Discipline sur le mois', 5, 'faible', 'excellente')
    d.scale('Gestion des émotions', 5, 'faible', 'excellente')
    d.scale('Régularité du travail', 5, 'faible', 'excellente')
    d.field('Moments difficiles et comment je les ai gérés', h=110)
    d.rest('Ce qui m\'aide à bien trader')

    d.new('Le mois prochain', 'Objectifs et plan')
    d.field('Grands rendez-vous du mois (BC, chiffres, élections)', h=110)
    d.field('Mes 3 objectifs (process, pas seulement résultat)', h=90)
    d.field('Ajustements de mon plan de trade', h=80)
    d.rest('Phase du Plan d\'action : où j\'en suis')

    d.new('Notes libres', '')
    d.rest('Notes', 200)
    d.save()


if __name__ == '__main__':
    out = os.path.join(os.path.dirname(__file__), '..', 'models')
    os.makedirs(out, exist_ok=True)
    daily(os.path.join(out, 'recap-quotidien.pdf'))
    weekly(os.path.join(out, 'recap-hebdo.pdf'))
    monthly(os.path.join(out, 'recap-mensuel.pdf'))
