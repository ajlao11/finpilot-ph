import {useState} from "react";
import {Image, Modal, ScrollView, Text, View} from "react-native";
import {SafeAreaView} from "react-native-safe-area-context";
import {articles, findArticles, sections, title, updated, version} from "../help/manual";
import {images} from "../help/images";
import {openManual} from "../help/output";
import {Button, Choices, Control, Copy, Field, Heading, Label, Panel, Row} from "./components";
import {useTheme} from "./theme";
import {spacing, typeSize} from "./tokens";

export function HelpButton({topic,label=title}:{topic?:string;label?:string}) {
  const [visible,setVisible]=useState(false);
  return <>
    <Button title={label} variant="link" onPress={()=>setVisible(true)}/>
    {visible && <HelpCenter initial={topic} close={()=>setVisible(false)}/>}
  </>;
}

function HelpCenter({initial,close}:{initial?:string;close:()=>void}) {
  const t=useTheme();
  const [id,select]=useState(initial);
  const [query,search]=useState("");
  const [group,choose]=useState("All");
  const [error,setError]=useState(false);
  const current=articles.find(a=>a.id===id);
  const results=findArticles(query,sections.indexOf(group));
  function link(key:string) {
    const article=articles.find(a=>a.id===key)!;
    return <Control key={key} accessibilityRole="button" tone="link" onPress={()=>select(key)}
      style={{alignItems:"flex-start",minHeight:44,paddingVertical:spacing.sm}}>
      <Text style={{...t.font.medium,fontSize:typeSize.input,color:t.primary,textDecorationLine:"underline"}}>{article.title}</Text>
    </Control>;
  }
  return <Modal visible onRequestClose={close} animationType="none">
    <SafeAreaView style={{flex:1,backgroundColor:t.bg}} testID="help-center">
      <View style={{flex:1,width:"100%",alignSelf:"center",maxWidth:820,paddingHorizontal:spacing.lg}}>
        <Row>
          <View style={{flexGrow:1,flexShrink:1}}><Heading>{title}</Heading></View>
          {current && <Button title="Contents" variant="link" onPress={()=>select(undefined)}/>}
          <Button title="Close" variant="secondary" onPress={close}/>
        </Row>
        <ScrollView key={id??"contents"} keyboardShouldPersistTaps="handled"
          contentContainerStyle={{gap:spacing.lg,paddingVertical:spacing.lg,paddingBottom:48}}>
          {current ? <>
            <Panel>
              <Label>{sections[current.group]}</Label>
              <Text accessibilityRole="header" style={{...t.font.bold,color:t.text,fontSize:typeSize.title}}>{current.title}</Text>
              {current.lines.map(line=><Text key={line} selectable
                style={{...t.font.body,fontSize:typeSize.input,lineHeight:25,color:t.text}}>{line}</Text>)}
              {images[current.id] && <>
                <Image source={images[current.id]} accessibilityLabel={current.caption} accessible
                  resizeMode="contain" style={{width:"100%",aspectRatio:1280/900}}/>
                <Copy>{current.caption}</Copy>
              </>}
            </Panel>
            <Panel><Heading>Related articles</Heading>{current.related.map(link)}</Panel>
          </> : <>
            <Panel>
              <Heading>Table of contents</Heading>
              <Field label="Search help" value={query} onChangeText={search} placeholder="Try payment history" autoCapitalize="none"/>
              <Choices values={["All",...sections]} value={group} onChange={choose}/>
              <Row>
                <Text accessibilityLiveRegion="polite" style={{...t.font.medium,color:t.text}}>
                  {results.length ? results.length+" article"+(results.length===1?"":"s") : "No matches. Try fewer words or choose All."}
                </Text>
                <Button title="Clear search" variant="link" onPress={()=>{search("");choose("All");}}/>
              </Row>
              <Button title="Print or save PDF" onPress={()=>{setError(false);openManual().catch(()=>setError(true));}}/>
              {error && <Copy color={t.danger}>Could not open the manual. Allow new tabs or check your print service.</Copy>}
            </Panel>
            {sections.map((name,i)=>{
              const matches=results.filter(a=>a.group===i);
              return matches.length ? <Panel key={name}><Heading>{name}</Heading>{matches.map(a=>link(a.id))}</Panel> : null;
            })}
          </>}
          <Copy>PUNDO · Grow at your own pace · Version {version} · Updated {updated}</Copy>
        </ScrollView>
      </View>
    </SafeAreaView>
  </Modal>;
}
