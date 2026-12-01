// 영단어 데이터
// w 단어 · ipa 발음기호 · lv 난이도(1 기초, 2 중급, 3 고급) · cats 분류(talk 회화, toeic, toefl, ielts, csat 수능, teps)
// zipf·rank 사용 빈도 (wordfreq 데이터: 위키백과·영화 자막·뉴스·책·웹 등 기반, zipf 7=매우 흔함 ~ 1=매우 드묾)
// senses 뜻별 정보: pos 품사 · ko 뜻 · main 가장 많이 쓰는 뜻 · feel 이 뜻일 때 왜 이 단어를 쓰는지 · ex [영어, 해석]
// scene 그림 장면 · aha 아하! 기억법 · parts 어근 분해 · ety 어원 · nuance 비슷한 말과 차이 · coll 자주 쓰는 표현 · syn 유의어
// *기울임* = 라틴어·그리스어 원어 (단어장 클릭 대상에서 빠짐)
const WORDS = [
  {
    w: "appreciate", ipa: "/əˈpriːʃieɪt/", lv: 1, zipf: 4.74, rank: 1852,
    cats: ["talk","toeic"], syn: ["thank","value","understand"],
    senses: [
      { pos: "동사", ko: "고마워하다, 감사하게 여기다", main: true,
        feel: "thanks처럼 고맙다고 '말하는' 데서 그치지 않고, 상대가 해 준 일의 가치를 알고 고마워한다는 느낌. 이메일·고객 안내처럼 정중한 자리에서 특히 많이 씁니다.",
        ex: [
          ["I really appreciate your help with the move.","이사 도와줘서 정말 고마워."],
          ["We appreciate your patience while we fix the problem.","문제를 해결하는 동안 기다려 주셔서 감사합니다."],
          ["I'd appreciate it if you could call me back today.","오늘 다시 전화 주시면 감사하겠습니다."],
          ["Thanks, I appreciate it!","고마워, 정말 감사해!"]
        ] },
      { pos: "동사", ko: "진가를 알아보다, 제대로 감상하다",
        feel: "음식·예술·건강처럼 원래 가치 있는 것을 '제대로 알아보고 즐긴다'는 느낌. 몰랐던 좋은 점을 깨달을 때 씁니다.",
        ex: [
          ["You don't appreciate good health until you lose it.","건강은 잃기 전까지 그 소중함을 모른다."],
          ["You need time to fully appreciate this painting.","이 그림을 제대로 감상하려면 시간이 필요하다."],
          ["He learned to appreciate classical music.","그는 클래식 음악의 진가를 알게 되었다."]
        ] },
      { pos: "동사", ko: "(사정을) 충분히 이해하다, 인식하다",
        feel: "상대의 어려움을 '알고 있다'고 먼저 공감해 주는 말. 반대 의견을 꺼내기 전에 쿠션처럼 자주 씁니다 (I appreciate that ~, but ...).",
        ex: [
          ["I appreciate that this is a difficult decision for you.","이게 당신에게 어려운 결정이라는 걸 이해해요."],
          ["We appreciate the risks, but we still want to go ahead.","위험이 있다는 건 충분히 알지만 그래도 진행하고 싶습니다."]
        ] },
      { pos: "동사 (자동사)", ko: "(가치·가격이) 오르다",
        feel: "집·주식·화폐의 '가치(price)'가 시간이 지나며 올라갈 때. 경제 기사 표현이고, 반대말은 depreciate(가치가 떨어지다).",
        ex: [
          ["Property in this area has appreciated by 20 percent.","이 지역 부동산 가치는 20퍼센트 올랐다."],
          ["The dollar appreciated against the yen.","달러가 엔화 대비 강세를 보였다."]
        ] }
    ],
    scene: [["🎁","선물을 받고"], ["🔍💎","가치를 알아보고"], ["🙏","진심으로 고마워!"]],
    aha: "price(가격)가 숨어 있어요. 값어치를 알아볼 줄 알아야 진심으로 고마워할 수 있죠.",
    parts: [["ap-","~에 (= ad)"], ["preci","가격 (price)"], ["-ate","동사"]],
    ety: "라틴어 *appretiare*(값을 매기다) ← *ad*(~에) + *pretium*(가격). '값을 매기다 → 진가를 알다 → 고맙게 여기다'로 뜻이 넓어졌습니다.",
    nuance: "thank는 고맙다고 '말하는' 것이고, appreciate는 그 일의 가치를 알고 고마워하는 것. 주로 일·행동을 목적어로 씁니다 (I appreciate your help / I appreciate it).",
    coll: ["I appreciate it","greatly appreciate","would appreciate it if","appreciate the value of"]
  },
  {
    w: "awkward", ipa: "/ˈɔːkwərd/", lv: 1, zipf: 4.29, rank: 4349,
    cats: ["talk"], syn: ["uncomfortable","embarrassing","clumsy"],
    senses: [
      { pos: "형용사", ko: "어색한, 거북한 (분위기·기분)", main: true,
        feel: "사람 사이 흐름이 매끄럽지 않고 삐걱대는 기분. 누구 잘못이라기보다 '공기'가 불편할 때 씁니다.",
        ex: [
          ["There was an awkward silence after he told the joke.","그가 농담을 한 뒤 어색한 침묵이 흘렀다."],
          ["I felt awkward at the party because I didn't know anyone.","아는 사람이 없어서 파티에서 어색했다."]
        ] },
      { pos: "형용사", ko: "곤란한, 난처한 (상황·질문)",
        feel: "대답하거나 처리하기 껄끄러운 상황. 부탁을 꺼낼 때 'This is a bit awkward, but...'으로 미리 양해를 구하는 말로 자주 씁니다.",
        ex: [
          ["Sorry, this is a bit awkward, but can I borrow some money?","좀 곤란한 부탁인데, 돈 좀 빌릴 수 있을까?"],
          ["She asked me an awkward question in front of everyone.","그녀는 모두 앞에서 나에게 곤란한 질문을 했다."]
        ] },
      { pos: "형용사", ko: "(동작이) 서투른, 어설픈",
        feel: "몸놀림이 자연스럽지 못하고 뻣뻣한 느낌. 사춘기처럼 '어설픈 시기'를 말할 때도 씁니다.",
        ex: [
          ["He made an awkward attempt to dance.","그는 어설프게 춤을 춰 보려 했다."],
          ["Teenagers often go through an awkward phase.","십대들은 흔히 어설픈 시기를 겪는다."]
        ] },
      { pos: "형용사", ko: "다루기 불편한, (모양·시간이) 애매한",
        feel: "물건 모양이나 시간대가 딱 맞지 않아 쓰기 불편할 때.",
        ex: [
          ["The box was an awkward shape to carry.","그 상자는 들고 가기 불편한 모양이었다."],
          ["Three o'clock is an awkward time for a meeting.","3시는 회의하기 애매한 시간이다."]
        ] }
    ],
    scene: [["🤝","악수하려는데"], ["🙋‍♂️🙅","상대는 하이파이브"], ["😬💦","…어색"]],
    aha: "awk = 거꾸로, ward = ~쪽으로. 서로 엇갈린 방향을 향하니 분위기가 삐걱거리는 거예요.",
    parts: [["awk","거꾸로, 엇나간"], ["-ward","~쪽으로 (toward와 같은 ward)"]],
    ety: "중세 영어 awkeward(잘못된 방향으로) ← 고대 노르드어 *afugr*(거꾸로 된) + -ward(방향).",
    nuance: "embarrassing은 '창피한' 개인 감정, awkward는 분위기·상황이 '삐걱대는' 느낌. 다루기 불편한 물건에도 씁니다.",
    coll: ["awkward silence","awkward moment","feel awkward","an awkward position"]
  },
  {
    w: "grab", ipa: "/ɡræb/", lv: 1, zipf: 4.52, rank: 2896,
    cats: ["talk"], syn: ["seize","catch","get"],
    senses: [
      { pos: "동사", ko: "(재빨리) 붙잡다, 움켜쥐다", main: true,
        feel: "순간적으로 손을 뻗어 '확' 잡는 동작. hold(계속 쥐고 있다)와 달리 빠르고 갑작스러운 느낌입니다.",
        ex: [
          ["He grabbed my arm to stop me from falling.","그는 내가 넘어지지 않게 내 팔을 붙잡았다."],
          ["She grabbed her bag and ran out the door.","그녀는 가방을 움켜쥐고 문밖으로 뛰어나갔다."]
        ] },
      { pos: "동사 (구어)", ko: "(간단히) 먹다·마시다, 얼른 가져오다",
        feel: "회화에서 '시간 들이지 않고 후딱' 하는 느낌. 거창한 식사가 아니라 가볍게 먹을 때 have 대신 씁니다.",
        ex: [
          ["Let's grab a coffee before the meeting.","회의 전에 커피 한잔하자."],
          ["I'll just grab something to eat on the way.","가는 길에 뭐 좀 대충 먹을게."],
          ["Can you grab me a bottle of water from the fridge?","냉장고에서 물 한 병 가져다줄래?"]
        ] },
      { pos: "동사", ko: "(관심·기회를) 사로잡다, 잡다",
        feel: "눈길이나 기회를 놓치지 않고 확 낚아채는 느낌. 광고·제목이 시선을 끌 때 단골.",
        ex: [
          ["The headline grabbed everyone's attention.","그 헤드라인이 모든 사람의 관심을 사로잡았다."],
          ["Grab the chance while you can.","할 수 있을 때 기회를 잡아."]
        ] },
      { pos: "명사", ko: "붙잡으려는 동작; (up for grabs) 누구나 차지할 수 있는",
        feel: "'up for grabs'는 아직 주인이 없어 먼저 잡는 사람이 임자라는 표현.",
        ex: [
          ["He made a grab for the ball.","그는 공을 잡으려고 손을 뻗었다."],
          ["The last two tickets are up for grabs.","마지막 표 두 장은 먼저 잡는 사람이 임자다."]
        ] }
    ],
    scene: [["✋","손을 쭉 뻗어"], ["☕","커피 한 잔 낚아채고"], ["🏃💨","바로 출발!"]],
    aha: "동남아 택시 앱 이름이 Grab인 이유: 길에서 차를 '얼른 잡아탄다'는 느낌이죠. grip, grasp와 묶어서 '꽉 쥐는' 소리로 기억하세요.",
    parts: [["grab","움켜쥐다 (한 덩어리 어근)"]],
    ety: "중세 네덜란드어·저지 독일어 *grabben*(움켜쥐다)에서 16세기에 들어왔습니다.",
    nuance: "grab은 빠르고 캐주얼하게 잡는 느낌, seize는 힘으로 강하게 빼앗는 느낌. 회화에서 'grab a coffee/bite'는 '간단히 먹다'로 아주 자주 씁니다.",
    coll: ["grab a coffee","grab a bite","grab attention","grab a seat"]
  },
  {
    w: "convenient", ipa: "/kənˈviːniənt/", lv: 1, zipf: 4.15, rank: 5588,
    cats: ["talk","toeic"], syn: ["handy","suitable","accessible"],
    senses: [
      { pos: "형용사", ko: "편리한, 쓰기 쉬운", main: true,
        feel: "수고나 시간을 덜어 줘서 편할 때. 방법·도구·서비스가 주어로 옵니다.",
        ex: [
          ["Online banking is fast and convenient.","온라인 뱅킹은 빠르고 편리하다."],
          ["Frozen meals are convenient but not very healthy.","냉동식품은 편리하지만 그다지 건강하지 않다."]
        ] },
      { pos: "형용사", ko: "(시간·형편이) 괜찮은, 적당한",
        feel: "상대 일정을 배려하며 물을 때 쓰는 정중한 말. ⚠️ 사람은 주어가 될 수 없어요: 'Are you convenient?' ✗ → 'Is it convenient for you?' ○",
        ex: [
          ["Is Tuesday afternoon convenient for you?","화요일 오후 괜찮으세요?"],
          ["Please call me back at your most convenient time.","가장 편하신 시간에 다시 전화 주세요."],
          ["It's not very convenient to talk right now.","지금은 통화하기가 좀 곤란해."]
        ] },
      { pos: "형용사", ko: "(위치가) 가까워서 편리한",
        feel: "어딘가에 '가까워서' 다니기 좋을 때. convenient for + 장소 형태로 씁니다.",
        ex: [
          ["The hotel is in a convenient location near the station.","그 호텔은 역 근처 편리한 위치에 있다."],
          ["The apartment is convenient for shops and schools.","그 아파트는 상점과 학교에 가까워 편리하다."]
        ] },
      { pos: "형용사 (비꼼)", ko: "(핑계로) 공교롭게 딱 맞는",
        feel: "너무 딱 맞아떨어져서 오히려 수상할 때 비꼬는 말투. 'How convenient!' = '거참 편리하기도 하지!'",
        ex: [
          ["How convenient that you forgot your wallet again!","또 지갑을 깜빡하다니 참 편리하기도 하네!"],
          ["It was a convenient excuse to leave early.","일찍 나가기에 딱 좋은 핑계였다."]
        ] }
    ],
    scene: [["🏠","집 문을 열면"], ["🏪","바로 앞에 편의점"], ["😌","편하다~"]],
    aha: "con(함께) + ven(오다). 필요한 게 다 함께 와 있으니 편리하죠. 편의점이 convenience store!",
    parts: [["con-","함께"], ["ven","오다"], ["-ient","형용사"]],
    ety: "라틴어 *convenire*(함께 오다, 들어맞다) ← *com*(함께) + *venire*(오다). convention(함께 모임), venue, event와 같은 뿌리.",
    nuance: "⚠️ 사람을 주어로 쓰지 않아요. 'I am convenient' ✗ → 'Is it convenient for you?' ○ 시간·장소·방법이 주어가 됩니다.",
    coll: ["a convenient time","convenient location","convenient for you","convenience store"]
  },
  {
    w: "honestly", ipa: "/ˈɑːnɪstli/", lv: 1, zipf: 4.69, rank: 2075,
    cats: ["talk"], syn: ["frankly","truly","sincerely"],
    senses: [
      { pos: "부사", ko: "솔직히 (말해서)", main: true,
        feel: "문장 맨 앞에 붙여 '지금부터 내 진짜 생각'이라는 신호. 회화에서 아주 자주 씁니다.",
        ex: [
          ["Honestly, I don't know what to do.","솔직히 어떻게 해야 할지 모르겠어."],
          ["Honestly, the movie was better than I expected.","솔직히 영화가 기대보다 좋았어."]
        ] },
      { pos: "부사", ko: "정말로, 진심으로 (강조)",
        feel: "내 말이 거짓이 아니라고 힘주어 말할 때. really보다 '진심'의 느낌이 강합니다.",
        ex: [
          ["I honestly thought the store was closed today.","나는 정말로 오늘 가게가 문 닫은 줄 알았어."],
          ["Can you honestly say you've never lied?","한 번도 거짓말한 적 없다고 진심으로 말할 수 있어?"]
        ] },
      { pos: "부사", ko: "정직하게, 거짓 없이",
        feel: "방법을 설명하는 원래 뜻. 동사 뒤에 옵니다.",
        ex: [
          ["Please answer the questions honestly.","질문에 솔직하게 답해 주세요."],
          ["He made his money honestly.","그는 정직하게 돈을 벌었다."]
        ] },
      { pos: "감탄사", ko: "아 진짜!, 정말이지 (짜증·어이없음)",
        feel: "단독으로 쓰면 '어휴, 정말!' 하는 짜증·답답함 표현.",
        ex: [
          ["Honestly! Can't you be quiet for five minutes?","아 진짜! 5분만 조용히 할 수 없어?"],
          ["Oh, honestly, what a mess!","아이고 정말, 엉망이네!"]
        ] }
    ],
    scene: [["🤥","거짓말 대신"], ["🙋","솔직히 말하면…"], ["😊","마음이 편해"]],
    aha: "h가 소리 나지 않아요 [아-니스틀리]. hour, honor처럼 묵음 h 삼총사로 기억!",
    parts: [["honest","정직한"], ["-ly","부사"]],
    ety: "라틴어 *honestus*(존경받는, 명예로운) ← *honos*(명예). '명예를 지키는 사람 = 거짓말하지 않는 사람'.",
    nuance: "문장 맨 앞 'Honestly,'는 '솔직히 말해서', 동사 뒤는 '정직하게'. 짜증 날 때 'Honestly!'는 '아 진짜!'라는 감탄입니다.",
    coll: ["to be honest","honestly speaking","I honestly think","answer honestly"]
  },
  {
    w: "recommend", ipa: "/ˌrekəˈmend/", lv: 1, zipf: 4.61, rank: 2459,
    cats: ["talk","toeic"], syn: ["suggest","advise","propose"],
    senses: [
      { pos: "동사", ko: "추천하다", main: true,
        feel: "직접 겪어 보고 '좋다'고 남에게 권할 때. 식당·책·제품 이야기에 가장 많이 씁니다.",
        ex: [
          ["Can you recommend a good restaurant around here?","이 근처 괜찮은 식당 추천해 줄 수 있어요?"],
          ["I highly recommend this book to anyone who likes history.","역사를 좋아하는 사람에게 이 책을 강력히 추천해."],
          ["Which dish would you recommend?","어떤 요리를 추천하시겠어요?"]
        ] },
      { pos: "동사", ko: "(~하라고) 권고하다, 권하다",
        feel: "의사·전문가·기관이 '그렇게 하는 게 좋다'고 조언할 때. recommend that 주어 (should) 동사원형 / recommend + -ing.",
        ex: [
          ["The doctor recommended that I get more sleep.","의사는 내게 잠을 더 자라고 권했다."],
          ["We recommend booking tickets at least a week in advance.","최소 일주일 전에 표를 예매하시길 권장합니다."]
        ] },
      { pos: "동사 (격식)", ko: "(장점이) ~을 돋보이게 하다",
        feel: "'have a lot / little to recommend it' 형태로 '내세울 장점이 많다/적다'.",
        ex: [
          ["The plan has a lot to recommend it.","그 계획은 장점이 많다."],
          ["The hotel has little to recommend it except its location.","그 호텔은 위치 말고는 내세울 게 별로 없다."]
        ] }
    ],
    scene: [["🍜","먹어 보니"], ["👍","여기 진짜 맛집이야"], ["👥","친구들에게 추천"]],
    aha: "re(다시, 강조) + commend(칭찬하다). 좋다고 칭찬하며 남에게 '맡긴다'는 느낌이에요.",
    parts: [["re-","강조"], ["commend","칭찬하다, 맡기다"]],
    ety: "중세 라틴어 *recommendare* ← *re-*(강조) + 라틴어 *commendare*(맡기다, 칭찬하다).",
    nuance: "시험에서는 'recommend A to B', 'recommend that 주어 (should) 동사원형' 형태가 정석. 회화에서는 'Can you recommend me a ~?'도 흔히 들립니다.",
    coll: ["highly recommend","recommend that","strongly recommended","a letter of recommendation"]
  },
  {
    w: "invoice", ipa: "/ˈɪnvɔɪs/", lv: 2, zipf: 3.27, rank: 20396,
    cats: ["toeic"], syn: ["bill","statement"],
    senses: [
      { pos: "명사", ko: "송장, (거래용) 청구서", main: true,
        feel: "물건이나 서비스를 제공한 쪽이 '이만큼 내 주세요' 하고 보내는 사업용 서류. 식당 계산서(bill)보다 공식적입니다.",
        ex: [
          ["Please find the invoice attached to this email.","이 이메일에 첨부된 청구서를 확인해 주세요."],
          ["The invoice must be paid within 30 days.","청구서는 30일 이내에 결제되어야 합니다."],
          ["There seems to be an error on the latest invoice.","최근 청구서에 오류가 있는 것 같습니다."],
          ["Could you send me a copy of the invoice?","청구서 사본을 보내 주시겠어요?"]
        ] },
      { pos: "동사", ko: "청구서를 보내다, 청구하다",
        feel: "invoice + 사람/회사: 그 상대에게 청구서를 발행한다는 뜻.",
        ex: [
          ["We will invoice you at the end of the month.","월말에 청구서를 보내드리겠습니다."],
          ["The supplier invoiced us for the extra parts.","공급업체가 추가 부품 비용을 우리에게 청구했다."]
        ] }
    ],
    scene: [["📦","물건을 보내면서"], ["📄💰","청구서도 같이"], ["💳","결제 완료"]],
    aha: "voice(목소리)와는 아무 상관 없어요! envoy(사절, 보내는 사람)의 친척, 물건과 함께 '보내는' 서류입니다.",
    parts: [["in-","안으로 (= en)"], ["voice","보내다 (envoy)"]],
    ety: "옛 영어 invoyes ← 중세 프랑스어 *envoi*(보내기, 발송물)의 복수형. 끝 -s 소리가 -ce 철자로 굳었습니다.",
    nuance: "bill: 식당·공과금 같은 일상 계산서 / invoice: 거래처에 보내는 사업용 청구서 / receipt: 돈을 낸 '뒤' 받는 영수증.",
    coll: ["issue an invoice","pay an invoice","invoice number","an unpaid invoice"]
  },
  {
    w: "deadline", ipa: "/ˈdedlaɪn/", lv: 1, zipf: 4.12, rank: 5871,
    cats: ["toeic","talk"], syn: ["due date","time limit"],
    senses: [
      { pos: "명사", ko: "마감 기한, 마감 시각", main: true,
        feel: "넘으면 끝장인 '선'이라는 어감이 살아 있는 말. 날짜와 시각 모두 가리킬 수 있고, 맞추면 meet, 놓치면 miss.",
        ex: [
          ["The deadline for the report is next Friday.","보고서 마감은 다음 주 금요일이다."],
          ["We worked overtime to meet the deadline.","우리는 마감을 맞추려고 야근했다."],
          ["Can we extend the deadline by two days?","마감을 이틀 연장할 수 있을까요?"],
          ["Applications received after the deadline will not be accepted.","마감 이후 접수된 지원서는 받지 않습니다."],
          ["I always feel stressed when a deadline is approaching.","마감이 다가오면 나는 항상 스트레스를 받는다."]
        ] }
    ],
    scene: [["⏰","시계는 째깍째깍"], ["📝😰","밤새 작업"], ["✅","마감 직전 제출!"]],
    aha: "진짜로 dead(죽음) + line(선)! 미국 남북전쟁 포로수용소에서 '넘으면 사살되는 선'을 부르던 말이 신문사 마감 용어가 됐어요.",
    parts: [["dead","죽음"], ["line","선"]],
    ety: "19세기 미국 포로수용소의 '넘으면 총살되는 경계선'에서 유래, 20세기 초 신문 인쇄 마감 시각을 가리키며 지금의 뜻이 됐습니다.",
    nuance: "마감을 '맞추다'는 meet, '놓치다'는 miss. 'tight deadline'은 촉박한 마감.",
    coll: ["meet a deadline","miss a deadline","a tight deadline","extend the deadline"]
  },
  {
    w: "reimburse", ipa: "/ˌriːɪmˈbɜːrs/", lv: 2, zipf: 3.06, rank: 26936,
    cats: ["toeic"], syn: ["refund","repay","compensate"],
    senses: [
      { pos: "동사", ko: "(먼저 쓴 비용을) 돌려주다, 환급하다", main: true,
        feel: "내가 회사·단체 일로 먼저 낸 돈을 나중에 그대로 돌려받는 상황. 토익 출장·경비 지문 단골입니다.",
        ex: [
          ["The company will reimburse you for travel expenses.","회사가 출장 경비를 환급해 줄 것입니다."],
          ["Please keep your receipts so we can reimburse you.","환급해 드릴 수 있도록 영수증을 보관해 주세요."],
          ["Employees are reimbursed within two weeks of submitting a claim.","직원들은 청구서 제출 후 2주 이내에 환급받는다."],
          ["Meals over fifty dollars will not be reimbursed.","50달러를 초과하는 식비는 환급되지 않습니다."]
        ] },
      { pos: "동사", ko: "(손해를) 변상하다, 배상하다",
        feel: "상대 잘못으로 생긴 비용을 물어 줄 때. compensate보다 '든 돈 그대로' 갚는다는 느낌이 강합니다.",
        ex: [
          ["The airline agreed to reimburse the cost of the hotel.","항공사는 호텔 비용을 변상하기로 동의했다."],
          ["The builder had to reimburse the owners for the damage.","시공사는 집주인에게 피해를 변상해야 했다."]
        ] }
    ],
    scene: [["🧾","출장비를 내가 먼저 쓰고"], ["👛➕💵","회사가 지갑에 다시 채워 줌"], ["😊","본전 회복"]],
    aha: "burse = purse(지갑)! re(다시) + im(안에) + burse(지갑): 돈을 다시 지갑 안에 넣어 주는 것.",
    parts: [["re-","다시"], ["im-","안에"], ["burse","지갑 (purse)"]],
    ety: "re- + imburse(지갑에 넣다) ← 중세 라틴어 *imbursare* ← *in*(안에) + *bursa*(지갑). 주식시장 bourse도 같은 뿌리.",
    nuance: "refund는 산 물건을 '환불'하는 것, reimburse는 내가 대신 쓴 비용을 '돌려받는' 것. 토익 출장·경비 지문 단골.",
    coll: ["reimburse expenses","reimburse A for B","be fully reimbursed","a reimbursement form"]
  },
  {
    w: "postpone", ipa: "/poʊstˈpoʊn/", lv: 1, zipf: 3.48, rank: 15480,
    cats: ["toeic","talk"], syn: ["delay","put off","defer"],
    senses: [
      { pos: "동사", ko: "연기하다, (뒤로) 미루다", main: true,
        feel: "정해진 일정을 '나중으로 다시 잡는' 것. 취소(cancel)가 아니라 언젠가는 한다는 전제가 있고, 의도치 않게 늦어지는 delay와 달리 일부러 미룹니다. 뒤에 동사가 오면 -ing.",
        ex: [
          ["The meeting has been postponed until next week.","회의가 다음 주로 연기되었다."],
          ["We had to postpone the trip because of the storm.","폭풍 때문에 여행을 미뤄야 했다."],
          ["Don't postpone going to the dentist.","치과 가는 걸 미루지 마."],
          ["The concert was postponed due to the singer's illness.","가수의 건강 문제로 콘서트가 연기되었다."],
          ["Can we postpone our lunch to Thursday?","점심 약속을 목요일로 미룰 수 있을까?"]
        ] }
    ],
    scene: [["📅","수요일 회의가"], ["➡️","뒤로 쭉 밀려서"], ["📆","다음 주로!"]],
    aha: "post(뒤에) + pone(두다). 일정을 뒤에 놓는 거예요. 오후를 뜻하는 p.m.(post meridiem)의 post와 같아요.",
    parts: [["post-","뒤에"], ["pone","두다, 놓다"]],
    ety: "라틴어 *postponere* ← *post*(뒤에) + *ponere*(두다). position, component, opponent가 모두 *ponere* 가족.",
    nuance: "postpone: 날짜를 다시 잡아 연기 / cancel: 아예 취소 / delay: 의도치 않게 늦어짐. 뒤에 동사가 오면 -ing (postpone going).",
    coll: ["postpone until","postpone a meeting","postponed indefinitely","postpone + -ing"]
  },
  {
    w: "inventory", ipa: "/ˈɪnvəntɔːri/", lv: 2, zipf: 4.14, rank: 5698,
    cats: ["toeic"], syn: ["stock","supply","list"],
    senses: [
      { pos: "명사", ko: "재고(품)", main: true,
        feel: "가게·창고에 지금 쌓여 있는 물건 전체. 비즈니스 영어에서 stock과 거의 같게 씁니다.",
        ex: [
          ["Our inventory of winter coats is running low.","겨울 코트 재고가 떨어져 가고 있다."],
          ["We need to check our inventory before placing a new order.","신규 주문 전에 재고를 확인해야 한다."],
          ["The new software helps us manage inventory more efficiently.","새 소프트웨어는 재고를 더 효율적으로 관리하도록 돕는다."]
        ] },
      { pos: "명사", ko: "재고 조사",
        feel: "물건을 하나하나 세어 확인하는 작업. take inventory / do an inventory.",
        ex: [
          ["The store closes early on Sunday to take inventory.","그 가게는 재고 조사를 위해 일요일에 일찍 문을 닫는다."],
          ["We do a full inventory twice a year.","우리는 1년에 두 번 전체 재고 조사를 한다."]
        ] },
      { pos: "명사", ko: "(물품·항목의) 목록, 명세서",
        feel: "재고가 아니어도 '빠짐없이 적은 목록'이면 inventory. 이사·임대 계약 때 가구 목록 등.",
        ex: [
          ["Please make an inventory of all the office equipment.","모든 사무 장비의 목록을 작성해 주세요."],
          ["The landlord gave us an inventory of the furniture.","집주인이 가구 목록을 우리에게 주었다."]
        ] },
      { pos: "동사", ko: "목록을 만들다, 하나하나 정리하다",
        feel: "명사 뜻을 그대로 동사로. 박물관·도서관 소장품 정리에 자주 씁니다.",
        ex: [
          ["Volunteers inventoried every book in the library.","자원봉사자들이 도서관의 모든 책 목록을 만들었다."],
          ["The museum is inventorying its collection.","박물관은 소장품 목록을 정리하고 있다."]
        ] }
    ],
    scene: [["🏬","창고에 들어가서"], ["📋✔️","하나하나 세며 적기"], ["📦📦","재고 목록 완성"]],
    aha: "invent(발명하다)의 원래 뜻은 '찾아내다'. 창고 안에서 찾아낸 물건들을 적은 목록이 inventory예요.",
    parts: [["in-","안에"], ["vent","오다 (찾아오다)"], ["-ory","~의 것, 장소"]],
    ety: "중세 라틴어 *inventorium* ← 라틴어 *invenire*(찾다, 발견하다) ← *in* + *venire*(오다).",
    nuance: "stock은 판매용으로 쌓아 둔 물건 자체, inventory는 재고 + 그 목록 + 재고 조사까지 넓게 씁니다.",
    coll: ["take inventory","inventory control","low inventory","an inventory list"]
  },
  {
    w: "negotiate", ipa: "/nɪˈɡoʊʃieɪt/", lv: 2, zipf: 3.99, rank: 7252,
    cats: ["toeic","ielts"], syn: ["bargain","discuss","settle"],
    senses: [
      { pos: "동사", ko: "협상하다, 교섭하다", main: true,
        feel: "서로 원하는 게 다를 때 주고받으며 합의점을 찾는 과정. 가격 흥정부터 국가 간 조약까지 두루 씁니다.",
        ex: [
          ["The two companies are negotiating a new contract.","두 회사는 새 계약을 협상 중이다."],
          ["I tried to negotiate a lower price for the car.","나는 차 가격을 깎으려고 흥정했다."],
          ["The union negotiated higher wages for its members.","노조는 조합원들을 위해 임금 인상을 협상해 냈다."],
          ["It's always worth trying to negotiate your salary.","연봉은 항상 협상해 볼 만한 가치가 있다."],
          ["Both sides refused to negotiate.","양측 모두 협상을 거부했다."]
        ] },
      { pos: "동사", ko: "(까다로운 길·장애물을) 잘 빠져나가다",
        feel: "어려운 지형을 요령 있게 '처리하며' 지나가는 느낌. 문학·묘사 글에서 보입니다.",
        ex: [
          ["The driver carefully negotiated the narrow mountain road.","운전자는 좁은 산길을 조심스럽게 빠져나갔다."],
          ["She slowly negotiated the icy steps.","그녀는 얼어붙은 계단을 천천히 조심조심 지나갔다."]
        ] }
    ],
    scene: [["🧑‍💼","이 가격으론 안 돼요"], ["🗣️↔️🗣️","밀고 당기고"], ["🤝","합의!"]],
    aha: "neg(없음) + otium(여가). '여가가 없는 것 = 일, 사업'이 됐고, 사업의 핵심은 협상이죠.",
    parts: [["neg-","아님"], ["oti","여가, 쉼"], ["-ate","동사"]],
    ety: "라틴어 *negotiari*(장사하다) ← *negotium*(일, 사업) ← *nec*(아님) + *otium*(여가).",
    nuance: "negotiate with + 사람, negotiate + 계약/가격. 'non-negotiable'은 '협상 불가'.",
    coll: ["negotiate a deal","negotiate with","negotiate a price","the negotiating table"]
  },
  {
    w: "hypothesis", ipa: "/haɪˈpɑːθəsɪs/", lv: 2, zipf: 3.87, rank: 8678,
    cats: ["toefl","ielts"], syn: ["theory","assumption","premise"],
    senses: [
      { pos: "명사", ko: "가설", main: true,
        feel: "실험·조사로 맞는지 확인하기 전의 '출발점 추측'. 과학·연구 글에서 주로 쓰며 복수형은 hypotheses.",
        ex: [
          ["The scientist designed an experiment to test her hypothesis.","그 과학자는 자신의 가설을 검증할 실험을 설계했다."],
          ["The results did not support the original hypothesis.","결과는 처음 가설을 뒷받침하지 않았다."],
          ["One hypothesis is that the dinosaurs died out after an asteroid hit Earth.","한 가설은 소행성이 지구에 충돌한 뒤 공룡이 멸종했다는 것이다."],
          ["Researchers proposed several hypotheses to explain the data.","연구자들은 그 데이터를 설명하기 위해 여러 가설을 제시했다."]
        ] },
      { pos: "명사", ko: "(논의의) 가정, 전제",
        feel: "과학이 아닌 일상 논리에서 '일단 ~라고 치고'의 뜻. on the hypothesis that ~.",
        ex: [
          ["At this point, it is only a hypothesis.","현재로서는 그건 가정에 불과하다."],
          ["Let's work on the hypothesis that he is telling the truth.","그가 사실을 말하고 있다는 가정하에 진행해 보자."]
        ] }
    ],
    scene: [["🤔💡","아마 이럴 거야"], ["🧪","실험해 보자"], ["📊","맞을까, 틀릴까?"]],
    aha: "hypo(아래) + thesis(놓기). 이론의 맨 아래에 깔아 두는 '출발점 추측'. thesis(논문)와 같은 단어예요.",
    parts: [["hypo-","아래"], ["thesis","놓기, 주장"]],
    ety: "그리스어 *hypothesis*(밑에 놓은 것, 전제) ← *hypo*(아래) + *tithenai*(놓다).",
    nuance: "hypothesis는 아직 검증 전 추측, theory는 여러 증거로 뒷받침된 큰 설명 체계. 복수형 hypotheses [-siːz].",
    coll: ["test a hypothesis","support the hypothesis","reject the hypothesis","a working hypothesis"]
  },
  {
    w: "phenomenon", ipa: "/fəˈnɑːmɪnən/", lv: 2, zipf: 4.13, rank: 5822,
    cats: ["toefl","csat"], syn: ["occurrence","event"],
    senses: [
      { pos: "명사", ko: "현상", main: true,
        feel: "눈에 보이거나 실제로 일어나는 일 중 설명이 필요한 것. 자연·사회 현상 모두. 복수형 phenomena 주의.",
        ex: [
          ["Rainbows are a natural phenomenon caused by light and water.","무지개는 빛과 물로 생기는 자연 현상이다."],
          ["Social media has become a global phenomenon.","소셜 미디어는 세계적인 현상이 되었다."],
          ["Scientists still cannot fully explain this phenomenon.","과학자들은 아직도 이 현상을 완전히 설명하지 못한다."],
          ["Homelessness is not a new phenomenon in big cities.","노숙은 대도시에서 새로운 현상이 아니다."],
          ["The northern lights are one of the most beautiful phenomena in nature.","오로라는 자연에서 가장 아름다운 현상 중 하나다."]
        ] },
      { pos: "명사", ko: "경이로운 사람·것, 천재, 대히트",
        feel: "현상처럼 '눈에 확 띄는' 존재라는 뜻에서 나온 말. 놀라운 재능의 사람이나 갑자기 뜬 것에 씁니다.",
        ex: [
          ["At just sixteen, she was a tennis phenomenon.","겨우 열여섯 살에 그녀는 테니스 천재였다."],
          ["The band became an overnight phenomenon.","그 밴드는 하룻밤 사이에 엄청난 화제가 되었다."]
        ] }
    ],
    scene: [["🌧️☀️","비 온 뒤 햇빛"], ["🌈","눈앞에 나타난 무지개"], ["😮","신기한 현상!"]],
    aha: "phen = 보이다. 눈에 '보이는' 것이 현상. phantom(유령), fantasy와 같은 뿌리예요.",
    parts: [["phen","보이다, 나타나다"], ["-omenon","~되는 것 (그리스어 어미)"]],
    ety: "그리스어 *phainomenon*(나타나는 것) ← *phainein*(보이다, 드러내다).",
    nuance: "복수형은 phenomena! 'a phenomena' ✗. 사람에게 쓰면 '경이로운 인물'이라는 뜻도 됩니다.",
    coll: ["a natural phenomenon","a global phenomenon","a social phenomenon","explain the phenomenon"]
  },
  {
    w: "sustain", ipa: "/səˈsteɪn/", lv: 2, zipf: 3.93, rank: 7987,
    cats: ["toefl","ielts"], syn: ["maintain","support","suffer"],
    senses: [
      { pos: "동사", ko: "(오래) 유지하다, 지속하다", main: true,
        feel: "멈추지 않게 계속 받쳐 주는 느낌. 성장·관심·노력처럼 끊기기 쉬운 것을 이어 갈 때.",
        ex: [
          ["It is hard to sustain motivation over a long project.","긴 프로젝트 내내 의욕을 유지하기는 어렵다."],
          ["The economy has sustained steady growth for five years.","경제는 5년간 꾸준한 성장을 지속해 왔다."]
        ] },
      { pos: "동사", ko: "(생명을) 지탱하다, 먹여 살리다",
        feel: "살아갈 수 있게 필요한 것을 공급한다는 뜻.",
        ex: [
          ["The forest provides enough food to sustain many animals.","그 숲은 많은 동물을 먹여 살릴 만큼 충분한 먹이를 제공한다."],
          ["Water is needed to sustain life.","생명을 유지하려면 물이 필요하다."]
        ] },
      { pos: "동사", ko: "(부상·피해를) 입다, 당하다",
        feel: "뉴스·보험 문서 표현. 'suffer'보다 사무적이고 객관적인 말투. 시험 빈출!",
        ex: [
          ["The driver sustained minor injuries in the accident.","운전자는 사고로 경상을 입었다."],
          ["The building sustained serious damage in the earthquake.","그 건물은 지진으로 심각한 피해를 입었다."]
        ] },
      { pos: "동사", ko: "(무게·부담을) 견디다, 떠받치다",
        feel: "아래에서 받친다는 원래 뜻이 가장 그대로 남은 쓰임.",
        ex: [
          ["The beams could not sustain the weight of the roof.","들보가 지붕 무게를 견디지 못했다."],
          ["The planet cannot sustain this level of pollution.","지구는 이 수준의 오염을 견뎌낼 수 없다."]
        ] },
      { pos: "동사 (법률)", ko: "(이의·판결을) 인정하다, 유지하다",
        feel: "법정 드라마의 'Objection sustained!'(이의 인정합니다). 반대는 overruled.",
        ex: [
          ["\"Objection sustained,\" said the judge.","\"이의를 인정합니다\"라고 판사가 말했다."],
          ["The higher court sustained the original ruling.","상급 법원은 원래 판결을 유지했다."]
        ] }
    ],
    scene: [["🌱","새싹을"], ["💧☀️","아래에서 계속 받쳐 주면"], ["🌳","오래 자란다"]],
    aha: "sus(아래) + tain(잡다). 아래에서 붙들어 받쳐 주니 '지속'돼요. contain, maintain, obtain이 모두 tain 가족!",
    parts: [["sus-","아래 (= sub)"], ["tain","잡다, 붙들다"]],
    ety: "고대 프랑스어 *sostenir* ← 라틴어 *sustinere* ← *sub*(아래) + *tenere*(잡다).",
    nuance: "시험 단골: sustain injuries/damage = 부상·피해를 '입다'. sustainable(지속 가능한)도 꼭 함께.",
    coll: ["sustainable development","sustain growth","sustain injuries","a sustained effort"]
  },
  {
    w: "deteriorate", ipa: "/dɪˈtɪriəreɪt/", lv: 3, zipf: 3.15, rank: 23804,
    cats: ["toefl","teps"], syn: ["worsen","decline","degrade"],
    senses: [
      { pos: "동사", ko: "(상태·관계가) 악화되다, 나빠지다", main: true,
        feel: "갑자기 무너지는 게 아니라 '점점' 나빠지는 과정. worsen보다 격식 있고 뉴스·보고서에 많이 나옵니다.",
        ex: [
          ["His health deteriorated quickly after the operation.","수술 후 그의 건강은 빠르게 악화되었다."],
          ["Relations between the two countries have deteriorated.","두 나라 사이의 관계가 악화되었다."],
          ["The weather is expected to deteriorate over the weekend.","주말 동안 날씨가 나빠질 것으로 예상된다."]
        ] },
      { pos: "동사", ko: "(물건·건물이) 낡다, 상하다, 노후화되다",
        feel: "시간·햇빛·습기 때문에 물질이 서서히 망가질 때. 시설물 점검 보고서의 '노후화'가 바로 이 단어.",
        ex: [
          ["Old paper deteriorates when it is exposed to sunlight.","오래된 종이는 햇빛에 노출되면 변질된다."],
          ["Without repairs, the bridge will continue to deteriorate.","보수하지 않으면 그 다리는 계속 노후화될 것이다."]
        ] }
    ],
    scene: [["🌹","싱싱한 장미가"], ["🥀","점점 시들고"], ["🍂","결국 바스러짐"]],
    aha: "de(아래로) + terior(더 ~한, 비교급). '더 아래로, 더 나쁘게' 내려가는 거예요. superior/inferior의 -ior와 같은 비교급!",
    parts: [["de-","아래로"], ["terior","더 ~한 (비교급)"], ["-ate","동사"]],
    ety: "후기 라틴어 *deteriorare*(더 나쁘게 하다) ← 라틴어 *deterior*(더 나쁜).",
    nuance: "worsen과 비슷하지만 더 격식 있고, 서서히 상태가 나빠지는 느낌. 건강·관계·날씨·건물에 두루 씁니다.",
    coll: ["health deteriorates","rapidly deteriorate","a deteriorating condition","deterioration"]
  },
  {
    w: "abundant", ipa: "/əˈbʌndənt/", lv: 2, zipf: 3.77, rank: 9991,
    cats: ["toefl","csat"], syn: ["plentiful","ample","rich"],
    senses: [
      { pos: "형용사", ko: "풍부한, 아주 많은", main: true,
        feel: "넘쳐흐를 만큼 '충분하고도 남는' 느낌. plentiful보다 격식 있고 자연·자원·증거에 잘 어울립니다.",
        ex: [
          ["The region has abundant natural resources.","그 지역은 천연자원이 풍부하다."],
          ["Fish were abundant in the river a century ago.","한 세기 전에는 그 강에 물고기가 많았다."],
          ["Fresh fruit is abundant in summer.","여름에는 신선한 과일이 풍부하다."],
          ["There is abundant evidence that exercise improves mood.","운동이 기분을 개선한다는 증거는 충분하다."],
          ["Oxygen is one of the most abundant elements on Earth.","산소는 지구에서 가장 풍부한 원소 중 하나다."]
        ] }
    ],
    scene: [["🌊","물결이 넘쳐흐르듯"], ["🐟🐟🐟","물고기가 가득"], ["🍎🍇🍊","먹을 것도 풍부"]],
    aha: "und = 물결(wave). 물결이 넘쳐흐를 만큼(ab-) 많다! undulate(물결치다)와 같은 뿌리.",
    parts: [["ab-","~에서 밖으로"], ["und","물결"], ["-ant","형용사"]],
    ety: "라틴어 *abundare*(넘쳐흐르다) ← *ab*(밖으로) + *undare*(물결치다) ← *unda*(물결).",
    nuance: "plentiful과 비슷하지만 더 격식 있음. 명사 abundance (an abundance of ~ = 풍부한 ~).",
    coll: ["abundant resources","abundant evidence","an abundance of","be abundant in"]
  },
  {
    w: "inevitable", ipa: "/ɪnˈevɪtəbl/", lv: 2, zipf: 4.08, rank: 6256,
    cats: ["toefl","ielts","csat"], syn: ["unavoidable","certain"],
    senses: [
      { pos: "형용사", ko: "피할 수 없는, 필연적인", main: true,
        feel: "아무리 애써도 결국 그렇게 될 수밖에 없다는 '운명' 같은 느낌. unavoidable보다 체념의 뉘앙스가 큽니다.",
        ex: [
          ["Change is inevitable in any organization.","어떤 조직에서든 변화는 불가피하다."],
          ["It was inevitable that someone would find out the truth.","누군가 진실을 알아내는 것은 시간문제였다."],
          ["Mistakes are an inevitable part of learning.","실수는 배움의 피할 수 없는 일부다."],
          ["Some delays are inevitable during construction.","공사 중 어느 정도의 지연은 불가피하다."]
        ] },
      { pos: "명사 (the inevitable)", ko: "피할 수 없는 일, 필연",
        feel: "the를 붙여 '올 것이 왔다'의 그 일.",
        ex: [
          ["We must accept the inevitable.","우리는 피할 수 없는 일을 받아들여야 한다."],
          ["The team's defeat seemed inevitable after the first half.","전반전 이후 그 팀의 패배는 불가피해 보였다."]
        ] },
      { pos: "형용사 (구어)", ko: "어김없이 등장하는, 늘 그렇듯 나오는",
        feel: "매번 빠지지 않고 나오는 것을 살짝 유머러스하게 말할 때.",
        ex: [
          ["My aunt asked the inevitable question: \"When are you getting married?\"","이모는 어김없이 그 질문을 했다. \"결혼은 언제 하니?\""],
          ["He arrived with his inevitable camera.","그는 늘 그렇듯 카메라를 들고 나타났다."]
        ] }
    ],
    scene: [["🏃","비를 피해 뛰어도"], ["🌧️","하늘 전체가 비"], ["💦","결국 젖을 수밖에"]],
    aha: "in(아님) + e(밖으로) + vit(피하다) + able. 피해서 빠져나갈 수가 없다!",
    parts: [["in-","아님"], ["e-","밖으로 (= ex)"], ["vit","피하다"], ["-able","~할 수 있는"]],
    ety: "라틴어 *inevitabilis* ← *in*(아님) + *evitabilis*(피할 수 있는) ← *evitare* ← *ex* + *vitare*(피하다).",
    nuance: "unavoidable과 거의 같지만 inevitable은 '어차피 그렇게 될 운명'의 느낌이 더 강해요. 'It is inevitable that ~' 구문.",
    coll: ["an inevitable result","almost inevitable","it is inevitable that","inevitably"]
  },
  {
    w: "significant", ipa: "/sɪɡˈnɪfɪkənt/", lv: 1, zipf: 4.98, rank: 1129,
    cats: ["ielts","toefl","csat"], syn: ["important","considerable","meaningful"],
    senses: [
      { pos: "형용사", ko: "(양·정도가) 상당한, 꽤 큰", main: true,
        feel: "무시할 수 없을 만큼 크다는 뜻. 그래프·통계 설명에서 big 대신 쓰는 격식 표현입니다.",
        ex: [
          ["There has been a significant increase in online shopping.","온라인 쇼핑이 상당히 증가했다."],
          ["She spent a significant amount of time preparing for the interview.","그녀는 면접 준비에 상당한 시간을 들였다."]
        ] },
      { pos: "형용사", ko: "중요한, 의미 있는",
        feel: "영향이나 의미가 커서 '주목해야 할' 때. important보다 '결과·영향'에 초점.",
        ex: [
          ["This discovery is significant for cancer research.","이 발견은 암 연구에 중요하다."],
          ["That date is significant to our family.","그 날짜는 우리 가족에게 의미가 깊다."]
        ] },
      { pos: "형용사 (통계)", ko: "(통계적으로) 유의미한",
        feel: "우연이 아니라고 볼 수 있을 만큼 차이가 있다는 전문 용어. 논문·보고서 필수.",
        ex: [
          ["The difference between the two groups was not significant.","두 집단 간 차이는 유의미하지 않았다."],
          ["The results were statistically significant.","결과는 통계적으로 유의미했다."]
        ] },
      { pos: "형용사", ko: "의미심장한, 뜻이 담긴",
        feel: "말하지 않아도 무언가를 암시하는 눈빛·침묵.",
        ex: [
          ["She gave me a significant look.","그녀는 나에게 의미심장한 눈빛을 보냈다."],
          ["There was a significant pause before he answered.","그가 대답하기 전 의미심장한 침묵이 흘렀다."]
        ] }
    ],
    scene: [["📈","그래프를 보니"], ["⬆️⬆️","확 올라갔다"], ["❗","의미 있는 변화!"]],
    aha: "sign(표시) + ific(만들다). 눈에 띄는 '표시를 남길' 만큼 중요하고 큰 거예요.",
    parts: [["sign","표시, 신호"], ["-ific","만들다"], ["-ant","형용사"]],
    ety: "라틴어 *significare*(표시로 보여 주다) ← *signum*(표시) + *facere*(만들다).",
    nuance: "'중요한'과 '상당한(양이 큰)' 두 뜻. 통계에서 statistically significant = '통계적으로 유의미한'. significant other = 연인·배우자.",
    coll: ["a significant increase","statistically significant","play a significant role","significant other"]
  },
  {
    w: "contribute", ipa: "/kənˈtrɪbjuːt/", lv: 1, zipf: 4.34, rank: 4008,
    cats: ["ielts","toeic"], syn: ["donate","add","cause"],
    senses: [
      { pos: "동사", ko: "기여하다, 이바지하다", main: true,
        feel: "여럿이 함께하는 일에 내 몫을 보태는 느낌. contribute A to B (B에 A를 보태다).",
        ex: [
          ["Everyone contributed ideas to the project.","모두가 그 프로젝트에 아이디어를 보탰다."],
          ["Tourism contributes greatly to the local economy.","관광업은 지역 경제에 크게 기여한다."],
          ["He didn't contribute much to the discussion.","그는 토론에 별로 기여하지 않았다."]
        ] },
      { pos: "동사", ko: "(돈·물건을) 기부하다, 내다",
        feel: "공동의 목적을 위해 돈을 '함께' 내는 것. donate보다 일상적이고 회비·선물 비용에도 씁니다.",
        ex: [
          ["Would you like to contribute to the charity?","자선 단체에 기부하시겠어요?"],
          ["Each member contributed twenty dollars for the gift.","회원마다 선물 비용으로 20달러씩 냈다."]
        ] },
      { pos: "동사", ko: "(~의) 한 원인이 되다",
        feel: "좋은 일뿐 아니라 나쁜 결과에도 씁니다. '유일한 원인'이 아니라 '여러 원인 중 하나'라는 뉘앙스가 핵심.",
        ex: [
          ["Stress can contribute to heart disease.","스트레스는 심장병의 한 원인이 될 수 있다."],
          ["Poor planning contributed to the project's failure.","부실한 계획이 프로젝트 실패의 한 원인이 되었다."]
        ] },
      { pos: "동사", ko: "(글을) 기고하다",
        feel: "잡지·신문·책에 글을 써서 보태는 것. 기고자는 contributor.",
        ex: [
          ["She regularly contributes to a travel magazine.","그녀는 여행 잡지에 정기적으로 기고한다."],
          ["He contributed an article to the newspaper.","그는 신문에 기사를 기고했다."]
        ] }
    ],
    scene: [["🧱","한 명이 벽돌 하나"], ["🧱🧱🧱","모두가 하나씩"], ["🏠","집이 완성!"]],
    aha: "con(함께) + tribute(나눠 바치다). 다 같이 조금씩 내놓는 것. distribute(나눠 주다), attribute와 같은 가족.",
    parts: [["con-","함께"], ["tribute","나누어 주다, 바치다"]],
    ety: "라틴어 *contribuere* ← *com*(함께) + *tribuere*(나누어 주다, 할당하다).",
    nuance: "contribute to는 좋은 기여뿐 아니라 나쁜 결과의 '원인이 되다'에도 써요. (Stress contributes to illness.)",
    coll: ["contribute to","contribute money","a contributing factor","make a contribution"]
  },
  {
    w: "consequence", ipa: "/ˈkɑːnsɪkwens/", lv: 2, zipf: 4.07, rank: 6347,
    cats: ["ielts","csat"], syn: ["result","outcome","effect"],
    senses: [
      { pos: "명사", ko: "(행동의) 결과, 대가", main: true,
        feel: "행동 뒤에 '따라오는' 결과. result가 중립이라면 consequence는 대체로 안 좋은 결과를 떠올리게 합니다.",
        ex: [
          ["Climate change has serious consequences for farmers.","기후 변화는 농민들에게 심각한 결과를 초래한다."],
          ["You have to accept the consequences of your actions.","너는 네 행동의 결과를 받아들여야 한다."],
          ["As a consequence of the strike, many flights were cancelled.","파업의 결과로 많은 항공편이 취소되었다."],
          ["He made the decision without thinking about the consequences.","그는 결과를 생각하지 않고 결정을 내렸다."]
        ] },
      { pos: "명사 (격식)", ko: "중요성 (of consequence)",
        feel: "'of no consequence' = 전혀 중요하지 않은. 딱딱한 글이나 격식 있는 말투.",
        ex: [
          ["It's of no consequence to me.","그건 나한테 아무 상관 없어."],
          ["Nothing of consequence happened at the meeting.","회의에서 중요한 일은 아무것도 없었다."]
        ] }
    ],
    scene: [["🍰🍰🍰","케이크를 매일 먹으면"], ["⚖️","체중계 위에서"], ["😵","결과가 따라온다"]],
    aha: "con(함께) + sequ(뒤따르다). 행동에 꼭 붙어서 뒤따라오는 것. sequence(순서), sequel(속편)과 같은 뿌리!",
    parts: [["con-","함께"], ["sequ","뒤따르다"], ["-ence","명사"]],
    ety: "라틴어 *consequentia* ← *consequi*(뒤따르다) ← *com*(함께) + *sequi*(따르다).",
    nuance: "result는 중립적인 결과, consequence는 대체로 '안 좋은 결과'를 암시합니다. as a consequence = 그 결과로.",
    coll: ["face the consequences","as a consequence","serious consequences","consequently"]
  },
  {
    w: "perspective", ipa: "/pərˈspektɪv/", lv: 2, zipf: 4.56, rank: 2694,
    cats: ["ielts","toefl"], syn: ["viewpoint","outlook","angle"],
    senses: [
      { pos: "명사", ko: "관점, 시각", main: true,
        feel: "어떤 자리에 서서 보느냐에 따라 달라지는 '보는 방식'. point of view보다 학술적이라 에세이·작문에 잘 맞습니다.",
        ex: [
          ["Living abroad gave me a new perspective on my own culture.","해외 생활은 내 문화에 대한 새로운 시각을 주었다."],
          ["Try to see the problem from her perspective.","그녀의 관점에서 문제를 보려고 노력해 봐."],
          ["From a business perspective, the plan makes sense.","사업적 관점에서 그 계획은 타당하다."],
          ["The article presents the issue from several perspectives.","그 기사는 여러 관점에서 문제를 다룬다."]
        ] },
      { pos: "명사", ko: "균형 잡힌 판단, 큰 그림",
        feel: "감정에 휩쓸리지 않고 한발 물러서 '실제 크기대로' 보는 것. keep / put things in perspective.",
        ex: [
          ["We need to keep things in perspective.","우리는 상황을 균형 있게 바라봐야 한다."],
          ["A long walk helped me get some perspective.","오래 걷고 나니 상황을 좀 더 객관적으로 볼 수 있었다."]
        ] },
      { pos: "명사 (미술)", ko: "원근법",
        feel: "멀리 있는 것은 작게 그려 깊이를 표현하는 기법. 관점이라는 뜻이 여기서 나왔습니다.",
        ex: [
          ["Young children often draw without perspective.","어린아이들은 흔히 원근법 없이 그림을 그린다."],
          ["The artist used perspective to make the room look deeper.","화가는 원근법으로 방을 더 깊어 보이게 했다."]
        ] }
    ],
    scene: [["👀","같은 컵을"], ["⬆️ ➡️","위에서 보면 ○, 옆에서 보면 ▭"], ["💡","보는 관점이 다르다"]],
    aha: "per(꿰뚫어) + spect(보다). spectator(관중), inspect(검사하다)처럼 spect는 '보다'.",
    parts: [["per-","꿰뚫어, 끝까지"], ["spect","보다"], ["-ive","형용사·명사"]],
    ety: "중세 라틴어 *perspectiva*(광학) ← 라틴어 *perspicere*(꿰뚫어 보다) ← *per* + *specere*(보다). 미술의 '원근법'도 같은 단어.",
    nuance: "point of view보다 학술적. keep/put things in perspective = 감정에 휩쓸리지 않고 균형 있게 보다.",
    coll: ["from my perspective","a new perspective","put things in perspective","different perspectives"]
  },
  {
    w: "crucial", ipa: "/ˈkruːʃl/", lv: 1, zipf: 4.28, rank: 4438,
    cats: ["ielts","toeic","csat"], syn: ["essential","vital","critical"],
    senses: [
      { pos: "형용사", ko: "결정적인, 매우 중요한", main: true,
        feel: "성패가 이것에 달렸다고 할 만큼 중요할 때. important보다 훨씬 강하고, 갈림길에 선 듯한 긴박감이 있습니다.",
        ex: [
          ["Sleep is crucial for good health.","수면은 건강에 매우 중요하다."],
          ["The next few days will be crucial for the negotiations.","앞으로 며칠이 협상에 결정적일 것이다."],
          ["She played a crucial role in the team's success.","그녀는 팀의 성공에 결정적인 역할을 했다."],
          ["It is crucial that we finish on time.","우리가 제시간에 끝내는 것이 매우 중요하다."],
          ["Clear communication is crucial in any relationship.","어떤 관계에서든 명확한 소통이 매우 중요하다."]
        ] }
    ],
    scene: [["🛣️","갈림길에 섰다"], ["↖️❓↗️","어느 쪽으로?"], ["🎯","이 선택이 결정적!"]],
    aha: "cruc = 십자가(cross). 길이 십자로 갈라지는 지점 = 운명을 가르는 결정적 순간.",
    parts: [["cruc","십자가, 교차로 (cross)"], ["-ial","형용사"]],
    ety: "프랑스어 crucial ← 라틴어 *crux, crucis*(십자가). 철학자 베이컨이 갈림길 표지판에 빗댄 '결정적 실험(*instantia crucis*)'에서 퍼졌습니다.",
    nuance: "important < crucial ≈ vital ≈ critical 순으로 강해요. 'It is crucial that 주어 (should) 동사원형'.",
    coll: ["a crucial role","a crucial moment","it is crucial that","a crucial factor"]
  },
  {
    w: "decline", ipa: "/dɪˈklaɪn/", lv: 1, zipf: 4.4, rank: 3617,
    cats: ["ielts","toeic","toefl"], syn: ["decrease","refuse","drop"],
    senses: [
      { pos: "동사·명사", ko: "감소하다, 줄다; 감소, 하락", main: true,
        feel: "그래프가 아래로 기우는 그림. 수·양·비율이 줄 때 decrease와 비슷하지만 '서서히 내려간다'는 느낌이 있습니다.",
        ex: [
          ["The number of smokers has declined steadily.","흡연자 수가 꾸준히 감소했다."],
          ["There was a sharp decline in sales last quarter.","지난 분기에 매출이 급격히 감소했다."]
        ] },
      { pos: "동사", ko: "(정중히) 거절하다, 사양하다",
        feel: "refuse보다 훨씬 공손한 거절. 초대·제안·논평 요청을 '사양할' 때 씁니다.",
        ex: [
          ["She politely declined the invitation.","그녀는 초대를 정중히 거절했다."],
          ["The company declined to comment on the report.","회사는 그 보도에 대한 논평을 거부했다."]
        ] },
      { pos: "동사·명사", ko: "쇠퇴하다, 약해지다; 쇠퇴",
        feel: "힘·건강·영향력이 기울어 가는 것. 도시·제국·건강에 잘 어울립니다.",
        ex: [
          ["The city went into decline after the factory closed.","공장이 문을 닫은 뒤 그 도시는 쇠퇴했다."],
          ["His health declined rapidly in his last years.","그의 건강은 말년에 급격히 쇠약해졌다."]
        ] }
    ],
    scene: [["📈","잘 오르던 그래프가"], ["📉","아래로 기울고"], ["🙅","초대도 정중히 거절"]],
    aha: "de(아래로) + cline(기울다). 그래프가 기울면 '감소', 고개를 기울이며 사양하면 '거절'. recline(뒤로 젖히다)과 같은 cline!",
    parts: [["de-","아래로"], ["cline","기울다"]],
    ety: "라틴어 *declinare*(옆으로 비키다, 기울다) ← *de*(아래로) + *clinare*(기울다).",
    nuance: "refuse보다 decline이 훨씬 정중한 거절. 명사로 'a decline in ~'(~의 감소).",
    coll: ["decline an invitation","a sharp decline","a decline in","a declining population"]
  },
  {
    w: "reluctant", ipa: "/rɪˈlʌktənt/", lv: 2, zipf: 3.81, rank: 9522,
    cats: ["csat","toefl"], syn: ["unwilling","hesitant"],
    senses: [
      { pos: "형용사", ko: "꺼리는, 마지못해 하는", main: true,
        feel: "속으로는 버티면서 끌려가듯 하는 마음. unwilling(아예 안 하려 함)과 달리 결국 '하긴 하는데 내키지 않는' 상태입니다. be reluctant to + 동사원형.",
        ex: [
          ["He was reluctant to admit his mistake.","그는 자신의 실수를 인정하기를 꺼렸다."],
          ["Many people are reluctant to change their habits.","많은 사람들이 습관 바꾸기를 꺼린다."],
          ["She gave a reluctant smile.","그녀는 마지못해 미소 지었다."],
          ["I was reluctant to leave my friends behind.","나는 친구들을 두고 떠나기가 내키지 않았다."],
          ["Investors are reluctant to take risks right now.","투자자들은 지금 위험을 감수하기를 꺼리고 있다."]
        ] }
    ],
    scene: [["🐶","목욕하자~"], ["🛁","버티고 끌려가는 강아지"], ["😣","마지못해 입수"]],
    aha: "re(반대로) + luct(씨름하다). 반대 방향으로 버둥거리며 끌려가는 모습 그대로!",
    parts: [["re-","반대로, 거슬러"], ["luct","씨름하다, 몸부림치다"], ["-ant","형용사"]],
    ety: "라틴어 *reluctari*(저항하다, 맞서 싸우다) ← *re*(거슬러) + *luctari*(씨름하다).",
    nuance: "'be reluctant to + 동사원형' 패턴으로 거의 굳어 있어요. unwilling보다 '하긴 하는데 내키지 않는' 느낌.",
    coll: ["be reluctant to","a reluctant agreement","reluctantly","reluctance"]
  },
  {
    w: "perceive", ipa: "/pərˈsiːv/", lv: 2, zipf: 3.72, rank: 10903,
    cats: ["csat","toefl"], syn: ["notice","recognize","regard"],
    senses: [
      { pos: "동사", ko: "인지하다, 감지하다, 알아차리다", main: true,
        feel: "보거나 듣거나 느껴서 '알아채는' 순간. notice보다 격식 있고, 미묘한 것을 감각으로 잡아낼 때 씁니다.",
        ex: [
          ["Dogs can perceive sounds that humans cannot hear.","개는 사람이 들을 수 없는 소리를 감지할 수 있다."],
          ["She perceived a change in his attitude.","그녀는 그의 태도 변화를 알아챘다."],
          ["Children perceive the world differently from adults.","아이들은 어른과 다르게 세상을 인식한다."]
        ] },
      { pos: "동사", ko: "(~로) 여기다, 받아들이다",
        feel: "사실과 상관없이 '어떻게 보이느냐'. be perceived as ~ (~로 여겨지다)는 수능·토플 빈출 구문.",
        ex: [
          ["He was perceived as a strong leader.","그는 강한 지도자로 여겨졌다."],
          ["How we perceive risk affects our decisions.","우리가 위험을 어떻게 받아들이는지가 결정에 영향을 준다."]
        ] }
    ],
    scene: [["👂🔊","작은 소리가 들리고"], ["🧠","뇌가 붙잡아서"], ["💡","아, 알아챘다!"]],
    aha: "per(완전히) + ceive(잡다). 감각으로 완전히 붙잡는 것. receive(받다), deceive(속이다)의 ceive도 '잡다'.",
    parts: [["per-","완전히"], ["ceive","잡다, 붙들다"]],
    ety: "고대 프랑스어 *perceivre* ← 라틴어 *percipere* ← *per*(완전히) + *capere*(잡다).",
    nuance: "be perceived as ~ = ~로 여겨지다 (수능·토플 빈출). 명사 perception(인식, 지각).",
    coll: ["be perceived as","perceive a change","perception","perceived risk"]
  },
  {
    w: "compensate", ipa: "/ˈkɑːmpenseɪt/", lv: 2, zipf: 3.78, rank: 9862,
    cats: ["csat","toeic"], syn: ["make up for","offset","repay"],
    senses: [
      { pos: "동사", ko: "보완하다, (부족함을) 메우다", main: true,
        feel: "모자란 쪽에 무언가를 더해 저울을 맞추는 그림. compensate for + 부족한 것.",
        ex: [
          ["He worked harder to compensate for his lack of experience.","그는 경험 부족을 만회하려고 더 열심히 일했다."],
          ["Good teamwork can compensate for individual weaknesses.","좋은 팀워크는 개인의 약점을 보완할 수 있다."],
          ["Nothing can compensate for the loss of a loved one.","사랑하는 사람을 잃은 것을 메워 줄 수 있는 것은 없다."]
        ] },
      { pos: "동사", ko: "보상하다, 배상하다, (대가를) 지급하다",
        feel: "손해나 노동에 대해 돈으로 갚는 것. compensate A for B (A에게 B를 보상하다). 명사 compensation(보상금).",
        ex: [
          ["Victims of the flood were compensated by the government.","홍수 피해자들은 정부로부터 보상을 받았다."],
          ["The company will compensate workers for overtime.","회사는 직원들에게 초과 근무 수당을 지급할 것이다."]
        ] }
    ],
    scene: [["⚖️↘️","저울이 한쪽으로 기울면"], ["➕💵","모자란 쪽에 채워서"], ["⚖️","균형 회복"]],
    aha: "com(함께) + pens(무게를 달다). 저울 양쪽을 맞춰 손해만큼 채워 주는 것. pension(연금), expensive와 같은 뿌리.",
    parts: [["com-","함께"], ["pens","무게를 달다, 지불하다"], ["-ate","동사"]],
    ety: "라틴어 *compensare*(저울질해 맞추다) ← *com*(함께) + *pensare*(무게를 달다) ← *pendere*(매달다).",
    nuance: "전치사 for가 핵심: compensate for ~(~을 보상·보완하다), compensate A for B(A에게 B를 보상하다).",
    coll: ["compensate for","compensate A for B","compensation","be fully compensated"]
  },
  {
    w: "inherent", ipa: "/ɪnˈhɪrənt/", lv: 3, zipf: 3.83, rank: 9193,
    cats: ["csat","teps"], syn: ["intrinsic","built-in","natural"],
    senses: [
      { pos: "형용사", ko: "내재된, 고유한, 본래부터 있는", main: true,
        feel: "밖에서 덧붙은 게 아니라 '원래 안에 붙어 있어서' 떼어낼 수 없는 성질. 위험·한계·약점과 자주 짝을 이룹니다. inherent in ~.",
        ex: [
          ["There are risks inherent in any investment.","모든 투자에는 내재된 위험이 있다."],
          ["Curiosity is inherent in human nature.","호기심은 인간 본성에 내재되어 있다."],
          ["The plan has some inherent weaknesses.","그 계획에는 근본적인 약점이 몇 가지 있다."],
          ["Every system has its inherent limitations.","모든 시스템에는 고유한 한계가 있다."],
          ["Conflict is inherent in any close relationship.","갈등은 모든 가까운 관계에 본래 존재한다."]
        ] }
    ],
    scene: [["🍉","수박을 자르면"], ["🔪","어디를 잘라도"], ["⚫","씨는 원래 안에 있다"]],
    aha: "in(안에) + her(달라붙다). 안에 딱 붙어 있어 떼어낼 수 없는 성질. adhere(들러붙다)와 같은 her!",
    parts: [["in-","안에"], ["her","달라붙다"], ["-ent","형용사"]],
    ety: "라틴어 *inhaerere*(~에 붙어 있다) ← *in*(안에) + *haerere*(달라붙다).",
    nuance: "inherent in ~ 형태로 자주 써요. inherit(물려받다)과 철자가 비슷하지만 다른 뿌리이니 주의!",
    coll: ["inherent in","an inherent risk","an inherent weakness","inherently"]
  },
  {
    w: "deliberate", ipa: "/dɪˈlɪbərət/", lv: 3, zipf: 3.82, rank: 9318,
    cats: ["csat","teps"], syn: ["intentional","careful","consider"],
    senses: [
      { pos: "형용사 [-rət]", ko: "의도적인, 고의의", main: true,
        feel: "실수나 우연이 아니라 '알고 일부러'. accidental의 반대. 부사 deliberately(일부러)도 매우 자주 씁니다.",
        ex: [
          ["It wasn't an accident; it was a deliberate attempt to hurt him.","그건 사고가 아니라 그를 해치려는 고의적인 시도였다."],
          ["Was that a deliberate mistake?","그거 일부러 한 실수였어?"],
          ["Improving a skill requires deliberate practice.","기술을 향상하려면 의도적인 연습이 필요하다."]
        ] },
      { pos: "형용사 [-rət]", ko: "신중한, 차분한, 찬찬한",
        feel: "서두르지 않고 하나하나 생각하며 움직이는 모습.",
        ex: [
          ["She spoke in a slow, deliberate voice.","그녀는 느리고 신중한 목소리로 말했다."],
          ["He walked with slow, deliberate steps.","그는 천천히 신중한 걸음으로 걸었다."]
        ] },
      { pos: "동사 [-reɪt]", ko: "숙고하다, 심의하다",
        feel: "저울질하듯 오래 따져 보는 것. 배심원·위원회의 '심의'에 특히 씁니다. 발음이 형용사와 달라요!",
        ex: [
          ["The jury deliberated for three days.","배심원단은 사흘 동안 숙의했다."],
          ["We deliberated over whether to move abroad.","우리는 해외로 이사할지 곰곰이 고민했다."]
        ] }
    ],
    scene: [["⚖️","저울에 올려놓고"], ["🤔🤔","곰곰이 따져 보고"], ["🎯","일부러, 신중하게"]],
    aha: "liber = 저울(*libra*). 별자리 천칭자리가 Libra! 저울에 꼼꼼히 달아 봤으니 '신중한, 의도적인'.",
    parts: [["de-","완전히"], ["liber","저울 (*libra*)"], ["-ate","형용사·동사"]],
    ety: "라틴어 *deliberare*(곰곰이 따지다) ← *de*(완전히) + *librare*(저울질하다) ← *libra*(저울).",
    nuance: "발음 주의: 형용사 [딜리버럿], 동사 [딜리버레이트]. deliberately = 일부러, 고의로.",
    coll: ["a deliberate attempt","a deliberate decision","deliberately","deliberate on"]
  },
  {
    w: "ambiguous", ipa: "/æmˈbɪɡjuəs/", lv: 2, zipf: 3.57, rank: 13460,
    cats: ["csat","teps","toefl"], syn: ["unclear","vague","uncertain"],
    senses: [
      { pos: "형용사", ko: "애매모호한, 두 가지 이상으로 해석되는", main: true,
        feel: "뜻이 '흐릿한'(vague) 게 아니라 이렇게도 저렇게도 읽혀서 헷갈리는 것. 문장·지시·결말에 잘 붙습니다.",
        ex: [
          ["The instructions were ambiguous, so nobody knew what to do.","지시가 모호해서 아무도 무엇을 해야 할지 몰랐다."],
          ["His answer was deliberately ambiguous.","그의 대답은 일부러 모호했다."],
          ["The ending of the movie is ambiguous.","그 영화의 결말은 여러 해석이 가능하다."],
          ["Avoid ambiguous words in a contract.","계약서에서는 모호한 단어를 피하라."],
          ["The data are ambiguous and can be read in two ways.","그 데이터는 모호해서 두 가지로 해석될 수 있다."]
        ] }
    ],
    scene: [["🦆","오리로 보이다가"], ["🐰","토끼로 보이기도"], ["❓","대체 뭐지?"]],
    aha: "ambi = 양쪽. 양쪽으로 끌려다니니 어느 쪽인지 모호해요. ambidextrous(양손잡이)의 ambi!",
    parts: [["ambi-","양쪽"], ["gu","몰다, 이끌다 (*agere*)"], ["-ous","형용사"]],
    ety: "라틴어 *ambiguus*(이리저리 흔들리는) ← *ambigere*(헤매다, 망설이다) ← *ambi*(양쪽) + *agere*(몰다).",
    nuance: "vague는 '흐릿하고 막연한', ambiguous는 '두 가지 이상으로 해석될 수 있는'. 명사 ambiguity.",
    coll: ["an ambiguous answer","deliberately ambiguous","ambiguity","an ambiguous meaning"]
  },
  {
    w: "meticulous", ipa: "/məˈtɪkjələs/", lv: 3, zipf: 3.24, rank: 21284,
    cats: ["teps","toefl"], syn: ["careful","thorough","precise"],
    senses: [
      { pos: "형용사", ko: "꼼꼼한, 세심한, 빈틈없는", main: true,
        feel: "작은 것 하나도 놓치지 않으려는 태도. careful보다 훨씬 강하고 대부분 칭찬으로 씁니다.",
        ex: [
          ["She is meticulous about keeping records.","그녀는 기록을 꼼꼼히 남기는 사람이다."],
          ["The report was written with meticulous attention to detail.","그 보고서는 세부 사항까지 세심하게 작성되었다."],
          ["He is a meticulous planner who never forgets anything.","그는 무엇 하나 잊지 않는 꼼꼼한 계획가다."],
          ["The restoration of the painting required meticulous work.","그 그림의 복원에는 정교한 작업이 필요했다."],
          ["Thanks to meticulous preparation, the event ran smoothly.","세심한 준비 덕분에 행사가 순조롭게 진행되었다."]
        ] }
    ],
    scene: [["🔍","돋보기를 들고"], ["🧵🪡","한 땀 한 땀"], ["✨","완벽하게"]],
    aha: "원래 뜻은 '겁 많은'(*metus* = 두려움)! 실수할까 두려워 하나하나 확인하다 보니 '꼼꼼한'이 됐어요.",
    parts: [["metic","두려움 (*metus*)"], ["-ulous","~로 가득한"]],
    ety: "라틴어 *meticulosus*(겁 많은) ← *metus*(두려움). 19세기에 '지나치게 조심스러운 → 꼼꼼한'으로 바뀌었습니다.",
    nuance: "careful보다 훨씬 강하고 칭찬하는 느낌. meticulous attention to detail은 이력서·평가서 단골 표현.",
    coll: ["meticulous attention to detail","meticulous planning","meticulously","meticulous records"]
  },
  {
    w: "alleviate", ipa: "/əˈliːvieɪt/", lv: 3, zipf: 3.52, rank: 14461,
    cats: ["teps","toefl"], syn: ["relieve","ease","reduce"],
    senses: [
      { pos: "동사", ko: "완화하다, 덜어 주다", main: true,
        feel: "문제를 없애는 게 아니라 무게를 '가볍게' 해 주는 것. 통증·스트레스·빈곤·교통 체증처럼 부담이 되는 것에 씁니다.",
        ex: [
          ["This medicine will alleviate the pain.","이 약이 통증을 완화해 줄 것이다."],
          ["The new road was built to alleviate traffic congestion.","교통 체증을 완화하기 위해 새 도로가 건설되었다."],
          ["Talking to a friend can alleviate stress.","친구와 이야기하면 스트레스가 줄어들 수 있다."],
          ["The government took steps to alleviate poverty.","정부는 빈곤을 완화하기 위한 조치를 취했다."],
          ["Nothing seemed to alleviate her anxiety.","어떤 것도 그녀의 불안을 덜어 주지 못하는 것 같았다."]
        ] }
    ],
    scene: [["🎒🏋️","무거운 짐이"], ["🪶","깃털처럼 가벼워져"], ["😌","한결 편해"]],
    aha: "levi = 가벼운. 짐을 가볍게 만들어 주는 것. lever(지렛대), elevator(들어 올리는 것)와 같은 뿌리!",
    parts: [["al-","~하게 (= ad)"], ["levi","가벼운"], ["-ate","동사"]],
    ety: "후기 라틴어 *alleviare* ← *ad*(~에) + *levis*(가벼운).",
    nuance: "고통·문제를 완전히 없애는 게 아니라 '덜어 주는' 것. relieve, ease보다 격식 있는 표현.",
    coll: ["alleviate pain","alleviate poverty","alleviate stress","alleviation"]
  },
  {
    w: "plausible", ipa: "/ˈplɔːzəbl/", lv: 3, zipf: 3.64, rank: 12298,
    cats: ["teps","csat"], syn: ["believable","reasonable","likely"],
    senses: [
      { pos: "형용사", ko: "그럴듯한, 타당해 보이는", main: true,
        feel: "들어 보면 말이 되지만 '진짜인지는 아직 모름'이라는 거리감이 있습니다. 설명·변명·시나리오에 붙어요.",
        ex: [
          ["His excuse sounded plausible at first.","그의 변명은 처음에는 그럴듯하게 들렸다."],
          ["That is the most plausible explanation for the accident.","그것이 그 사고에 대한 가장 타당한 설명이다."],
          ["It is plausible that prices will rise again next year.","내년에 가격이 다시 오를 가능성도 충분히 있다."],
          ["She gave a plausible reason for being late.","그녀는 늦은 데 대해 그럴듯한 이유를 댔다."]
        ] },
      { pos: "형용사 (사람)", ko: "말을 그럴싸하게 하는, 말솜씨 좋은",
        feel: "사람에게 쓰면 '믿음이 가게 말하지만 조심해야 할' 부정적 뉘앙스.",
        ex: [
          ["He was a plausible liar.","그는 그럴싸하게 거짓말을 하는 사람이었다."],
          ["The salesman was plausible but untrustworthy.","그 판매원은 말은 그럴싸했지만 믿을 수 없었다."]
        ] }
    ],
    scene: [["🗣️","그럴싸한 말솜씨에"], ["👏👏","박수가 나오지만"], ["🤨","진짜일까?"]],
    aha: "applause(박수)와 같은 뿌리! 박수 받을 만큼 그럴듯하지만, 진짜인지는 아직 몰라요.",
    parts: [["plaus","박수치다 (*plaudere*)"], ["-ible","~할 만한"]],
    ety: "라틴어 *plausibilis*(박수 받을 만한) ← *plaudere*(박수치다).",
    nuance: "'그럴듯해 보이는'이라 진위가 확인되지 않았다는 뉘앙스. 반대말 implausible(믿기 어려운).",
    coll: ["a plausible explanation","a plausible excuse","highly plausible","plausibility"]
  },
  {
    w: "scrutinize", ipa: "/ˈskruːtənaɪz/", lv: 3, zipf: 2.76, rank: 39079,
    cats: ["teps","toefl"], syn: ["examine","inspect","analyze"],
    senses: [
      { pos: "동사", ko: "면밀히 조사하다, 꼼꼼히 뜯어보다", main: true,
        feel: "작은 흠까지 찾으려고 비판적인 눈으로 샅샅이 보는 것. examine보다 '감시·검증'의 압박감이 큽니다.",
        ex: [
          ["The committee will scrutinize the budget carefully.","위원회는 예산을 면밀히 검토할 것이다."],
          ["She scrutinized the contract before signing it.","그녀는 서명하기 전에 계약서를 꼼꼼히 살폈다."],
          ["Every decision the president makes is scrutinized by the media.","대통령의 모든 결정은 언론의 철저한 감시를 받는다."],
          ["The detective scrutinized the photograph for clues.","형사는 단서를 찾으려고 사진을 자세히 살펴보았다."],
          ["Scientists scrutinize each other's work before it is published.","과학자들은 논문이 출판되기 전에 서로의 연구를 면밀히 검토한다."]
        ] }
    ],
    scene: [["📄","계약서 한 장을"], ["🔍🔍","한 줄씩 샅샅이"], ["🕵️","숨은 조항 발견!"]],
    aha: "누더기(*scruta*)까지 뒤질 만큼 샅샅이 조사한다는 설이 있어요. 명사 scrutiny(정밀 조사)와 함께!",
    parts: [["scrutin","뒤지다, 조사하다"], ["-ize","동사"]],
    ety: "scrutiny ← 후기 라틴어 *scrutinium* ← 라틴어 *scrutari*(뒤지다, 조사하다). *scruta*(넝마, 잡동사니)에서 왔다는 설이 유력합니다.",
    nuance: "examine보다 훨씬 꼼꼼하고 비판적인 시선. 'under scrutiny' = 감시·검증을 받는 중.",
    coll: ["scrutinize closely","under scrutiny","public scrutiny","careful scrutiny"]
  },
  {
    w: "unprecedented", ipa: "/ʌnˈpresɪdentɪd/", lv: 3, zipf: 3.82, rank: 9416,
    cats: ["teps","ielts"], syn: ["unparalleled","extraordinary","new"],
    senses: [
      { pos: "형용사", ko: "전례 없는, 유례없는", main: true,
        feel: "'역사상 처음'이라는 강한 말. 좋은 일·나쁜 일 모두에 쓰고, 뉴스와 IELTS 작문 단골입니다.",
        ex: [
          ["The country is facing an unprecedented economic crisis.","그 나라는 전례 없는 경제 위기에 직면해 있다."],
          ["The film enjoyed unprecedented success.","그 영화는 전례 없는 성공을 거두었다."],
          ["Prices rose at an unprecedented rate.","물가가 유례없는 속도로 올랐다."],
          ["It is unprecedented for a student to win this award.","학생이 이 상을 받는 것은 전례가 없는 일이다."],
          ["Technology is changing at an unprecedented pace.","기술이 전례 없는 속도로 변하고 있다."]
        ] }
    ],
    scene: [["👣","앞서 간 발자국이"], ["❌","하나도 없는 길"], ["🚀","처음 가는 길!"]],
    aha: "un(아님) + pre(앞) + ced(가다). '앞서 간 예(precedent)가 없다' = 전례 없는. precede, proceed와 같은 ced!",
    parts: [["un-","아님"], ["pre-","앞"], ["ced","가다"], ["-ent·-ed","형용사"]],
    ety: "un- + precedented ← precedent(선례) ← 라틴어 *praecedere*(앞서 가다) ← *prae*(앞) + *cedere*(가다).",
    nuance: "좋은 일(전례 없는 성공)과 나쁜 일(전례 없는 위기) 모두에 써요. 뉴스·IELTS 작문 단골.",
    coll: ["on an unprecedented scale","an unprecedented crisis","unprecedented success","at an unprecedented rate"]
  },
  {
    w: "concede", ipa: "/kənˈsiːd/", lv: 3, zipf: 3.48, rank: 15370,
    cats: ["teps","toefl"], syn: ["admit","acknowledge","yield"],
    senses: [
      { pos: "동사", ko: "(마지못해) 인정하다", main: true,
        feel: "버티다가 결국 '네 말이 맞다'고 한발 물러서는 느낌. admit보다 패배나 양보의 뉘앙스가 강합니다.",
        ex: [
          ["He finally conceded that he had been wrong.","그는 마침내 자신이 틀렸다는 것을 인정했다."],
          ["I concede that your plan has some advantages.","네 계획에 몇 가지 장점이 있다는 건 인정할게."],
          ["The candidate conceded defeat late last night.","그 후보는 어젯밤 늦게 패배를 인정했다."]
        ] },
      { pos: "동사", ko: "(권리·요구·영토를) 내주다, 양보하다",
        feel: "협상이나 분쟁에서 가진 것을 넘겨주는 것. 명사 concession(양보).",
        ex: [
          ["The government refused to concede to the protesters' demands.","정부는 시위대의 요구에 양보하기를 거부했다."],
          ["The country was forced to concede territory.","그 나라는 영토를 내줄 수밖에 없었다."]
        ] },
      { pos: "동사 (스포츠)", ko: "(골·점수를) 내주다, 실점하다",
        feel: "축구 중계에서 아주 흔한 표현.",
        ex: [
          ["The team conceded two goals in the first half.","그 팀은 전반전에 두 골을 내주었다."],
          ["We haven't conceded a goal in five games.","우리는 다섯 경기째 한 골도 내주지 않았다."]
        ] }
    ],
    scene: [["⚔️","끝까지 버티다가"], ["🏳️","한 발 물러서서"], ["🤝","네 말이 맞아"]],
    aha: "con(완전히) + cede(물러나다). 완전히 물러서니 '인정·양보'. recede(물러가다)와 같은 cede!",
    parts: [["con-","완전히"], ["cede","물러나다, 가다"]],
    ety: "라틴어 *concedere*(물러서다, 양보하다) ← *com*(완전히) + *cedere*(가다, 물러나다).",
    nuance: "admit보다 '마지못해, 패배를 받아들이듯' 인정하는 느낌. 스포츠에서 concede a goal = 골을 '내주다'.",
    coll: ["concede defeat","concede that","concede a goal","make a concession"]
  }
];
